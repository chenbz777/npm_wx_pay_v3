const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const axios = require('axios');

const WxPayV3 = require('../lib');
const { request, date, random } = require('../lib/utils');

// 动态生成两套 RSA-2048 密钥对：一套模拟商户证书，一套模拟微信支付平台证书
const merchantKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const platformKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const API_KEY_V3 = '0123456789abcdef0123456789abcdef'; // 32 bytes for aes-256-gcm

function createPayInstance(overrides = {}) {
  return new WxPayV3({
    appId: 'wx_test_appid',
    mchId: '1900000001',
    apiKeyV3: API_KEY_V3,
    serialNo: 'MERCHANT_SERIAL_NO_123',
    privateKey: merchantKeys.privateKey,
    publicKey: platformKeys.publicKey,
    platformPublicKey: platformKeys.publicKey,
    platformCertSerialNo: 'PLATFORM_SERIAL_NO_456',
    payNotifyUrl: 'https://example.com/notify/pay',
    refundNotifyUrl: 'https://example.com/notify/refund',
    ...overrides,
  });
}

function parseAuthorization(authHeader) {
  assert.match(authHeader, /^WECHATPAY2-SHA256-RSA2048 /);
  const fields = {};
  const re = /(\w+)="([^"]+)"/g;
  let match;
  while ((match = re.exec(authHeader)) !== null) {
    fields[match[1]] = match[2];
  }
  return fields;
}

function verifyRequestAuth(method, url, body, authHeader) {
  const { mchid, nonce_str, signature, timestamp, serial_no } = parseAuthorization(authHeader);
  assert.equal(mchid, '1900000001');
  assert.equal(serial_no, 'MERCHANT_SERIAL_NO_123');
  const bodyStr = method === 'GET' ? '' : JSON.stringify(body);
  const message = `${method}\n${url}\n${timestamp}\n${nonce_str}\n${bodyStr}\n`;
  return crypto
    .createVerify('RSA-SHA256')
    .update(message, 'utf-8')
    .verify(merchantKeys.publicKey, signature, 'base64');
}

test('导出方式：支持直接 require 和 ESM default import', async () => {
  assert.equal(typeof WxPayV3, 'function');
  assert.equal(createPayInstance() instanceof WxPayV3, true);

  const esmMod = await import('../lib/index.js');
  assert.equal(esmMod.default, WxPayV3);
});

test('request 模块不污染全局 axios.defaults，且兼容无 error.response 的网络错误', async () => {
  assert.equal(axios.defaults.baseURL, undefined);
  assert.equal(axios.defaults.timeout, 0);
  assert.equal(request.http.defaults.baseURL, 'https://api.mch.weixin.qq.com');
  assert.equal(request.http.defaults.timeout, 6000);

  const originalAdapter = request.http.defaults.adapter;
  try {
    // 1. 模拟网络超时（无 error.response）
    request.http.defaults.adapter = async () => {
      const err = new Error('timeout of 6000ms exceeded');
      err.code = 'ECONNABORTED';
      throw err;
    };

    await assert.rejects(
      () => request.get('/v3/test-timeout'),
      (err) => {
        assert.equal(err instanceof Error, true);
        assert.equal(err.code, 'ECONNABORTED');
        return true;
      }
    );

    // 2. 模拟服务端 400 响应（有 error.response）
    request.http.defaults.adapter = async () => {
      const err = new Error('Request failed with status code 400');
      err.response = {
        status: 400,
        headers: { 'request-id': 'req-123' },
        data: { code: 'PARAM_ERROR', message: '参数错误' },
      };
      throw err;
    };

    await assert.rejects(
      () => request.post('/v3/test-400', { a: 1 }),
      (err) => {
        assert.equal(err.status, 400);
        assert.deepEqual(err.data, { code: 'PARAM_ERROR', message: '参数错误' });
        return true;
      }
    );
  } finally {
    request.http.defaults.adapter = originalAdapter;
  }
});

test('6 个 POST 接口传入 options 时，实际发送体为 postData 且与 Authorization 签名一致', async () => {
  const pay = createPayInstance();
  const captured = [];
  const originalPost = request.post;

  request.post = async (url, body, headers) => {
    captured.push({ url, body, headers });
    return { status: 200, headers: {}, data: { ok: true } };
  };

  try {
    await pay.jsApi('ORDER_1', 'openid_1', 100, '商品1', { attach: 'extra_jsapi' });
    await pay.h5Pay('ORDER_2', 200, '商品2', '1.2.3.4', { attach: 'extra_h5' });
    await pay.nativePay('ORDER_3', 300, '商品3', { attach: 'extra_native' });
    await pay.appPay('ORDER_4', 400, '商品4', { attach: 'extra_app' });
    await pay.refundDomestic({ out_trade_no: 'ORDER_5' }, 'REFUND_5', 500, 100, { reason: '不想要了' });
    await pay.transferBatches('BATCH_6', '批次6', '备注6', [
      { out_detail_no: 'DETAIL_6', transfer_amount: 100, transfer_remark: '发奖金', openid: 'openid_6' },
    ], { transfer_scene_id: '1001' });

    assert.equal(captured.length, 6);

    assert.equal(captured[0].body.attach, 'extra_jsapi');
    assert.equal(captured[1].body.attach, 'extra_h5');
    assert.equal(captured[2].body.attach, 'extra_native');
    assert.equal(captured[3].body.attach, 'extra_app');
    assert.equal(captured[4].body.reason, '不想要了');
    assert.equal(captured[5].body.transfer_scene_id, '1001');

    for (const item of captured) {
      assert.equal(
        verifyRequestAuth('POST', item.url, item.body, item.headers.Authorization),
        true,
        `Signature verification failed for ${item.url}`
      );
    }
  } finally {
    request.post = originalPost;
  }
});

test('部分退款参数顺序正确：amountTotal 为原订单金额，amountRefund 为退款金额', async () => {
  const pay = createPayInstance();
  const calls = [];
  const originalPost = request.post;

  request.post = async (url, body, headers) => {
    calls.push({ url, body, headers });
    return { status: 200, headers: {}, data: { refund_id: 'wx_refund_1' } };
  };

  try {
    await pay.refundDomesticByTransactionId('TX_1001', 'REF_1001', 10000, 150);
    await pay.refundDomesticByOutTradeNo('OUT_1002', 'REF_1002', 20000, 300);

    assert.equal(calls[0].body.transaction_id, 'TX_1001');
    assert.deepEqual(calls[0].body.amount, { total: 10000, refund: 150, currency: 'CNY' });

    assert.equal(calls[1].body.out_trade_no, 'OUT_1002');
    assert.deepEqual(calls[1].body.amount, { total: 20000, refund: 300, currency: 'CNY' });
  } finally {
    request.post = originalPost;
  }
});

test('verifySignature 支持原始 rawBody 字符串、对象兼容及平台公钥切换', () => {
  const pay = createPayInstance();
  const timestamp = '1700000000';
  const nonce = 'nonce_abc123';
  // 故意带换行和空格的原始 JSON 报文，验证直接按 rawBody 验签不会因重新 stringify 失真
  const rawBody = '{\n  "id": "EV-123",\n  "event_type": "TRANSACTION.SUCCESS"\n}';

  const signStr = `${timestamp}\n${nonce}\n${rawBody}\n`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(signStr, 'utf-8')
    .sign(platformKeys.privateKey, 'base64');

  assert.equal(pay.verifySignature(signature, timestamp, nonce, rawBody), true);
  // 篡改内容必须验签失败
  assert.equal(pay.verifySignature(signature, timestamp, nonce, rawBody.replace('EV-123', 'EV-999')), false);

  // 兼容对象传参（标准紧凑 JSON）
  const objBody = { id: 'EV-456', event_type: 'REFUND.SUCCESS' };
  const objSig = crypto
    .createSign('RSA-SHA256')
    .update(`${timestamp}\n${nonce}\n${JSON.stringify(objBody)}\n`, 'utf-8')
    .sign(platformKeys.privateKey, 'base64');
  assert.equal(pay.verifySignature(objSig, timestamp, nonce, objBody), true);
});

test('decryptAES 正确解密 AES-256-GCM JSON 与纯文本密文', () => {
  const pay = createPayInstance();
  const aad = 'transaction';
  const iv = '123456789012'; // 12 bytes nonce

  const encrypt = (plain) => {
    const cipher = crypto.createCipheriv('aes-256-gcm', API_KEY_V3, iv);
    cipher.setAAD(Buffer.from(aad, 'utf-8'));
    const encrypted = Buffer.concat([cipher.update(plain, 'utf-8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([encrypted, authTag]).toString('base64');
  };

  const payload = { out_trade_no: 'ORDER_999', trade_state: 'SUCCESS', amount: { total: 8800 } };
  const cipherText = encrypt(JSON.stringify(payload));
  assert.deepEqual(pay.decryptAES(cipherText, aad, iv), payload);

  const plainTextCipher = encrypt('plain-text-certificate-content');
  assert.equal(pay.decryptAES(plainTextCipher, aad, iv), 'plain-text-certificate-content');
});

test('transferBatches 自动 RSA-OAEP 加密 user_name、不篡改原数组并附带 Wechatpay-Serial 头', async () => {
  const pay = createPayInstance();
  let captured = null;
  const originalPost = request.post;

  request.post = async (url, body, headers) => {
    captured = { url, body, headers };
    return { status: 200, headers: {}, data: { batch_id: 'batch_001' } };
  };

  try {
    const details = [
      {
        out_detail_no: 'D_001',
        transfer_amount: 200000,
        transfer_remark: '大额转账',
        openid: 'openid_001',
        user_name: '张三',
      },
    ];

    await pay.transferBatches('B_001', '批量转账', '发薪', details);

    // 不原地修改调用方传入的 details
    assert.equal(details[0].user_name, '张三');

    const encryptedName = captured.body.transfer_detail_list[0].user_name;
    assert.notEqual(encryptedName, '张三');

    // 用平台私钥 RSA-OAEP(SHA-1) 解密还原
    const decrypted = crypto.privateDecrypt(
      {
        key: platformKeys.privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha1',
      },
      Buffer.from(encryptedName, 'base64')
    ).toString('utf-8');

    assert.equal(decrypted, '张三');
    assert.equal(captured.headers['Wechatpay-Serial'], 'PLATFORM_SERIAL_NO_456');
    assert.equal(
      verifyRequestAuth('POST', captured.url, captured.body, captured.headers.Authorization),
      true
    );
  } finally {
    request.post = originalPost;
  }
});

test('工具函数：createOrderNo、random.str、date.getTimestamp10', () => {
  const pay = createPayInstance();
  const orderNo1 = pay.createOrderNo();
  const orderNo2 = pay.createOrderNo();
  assert.match(orderNo1, /^[0-9a-f]{32}$/);
  assert.notEqual(orderNo1, orderNo2);

  const nonce = random.str(32);
  assert.match(nonce, /^[0-9a-zA-Z]{32}$/);

  // 1700000000.999 秒应向下取整为 1700000000，避免时间戳跑进未来 1 秒
  assert.equal(date.getTimestamp10(new Date(1700000000999)), '1700000000');
});

test('request 通用已签名请求入口支持 GET / POST / 附加请求头与无体 POST', async () => {
  const pay = createPayInstance();
  const captured = [];
  const originalGet = request.get;
  const originalPost = request.post;

  request.get = async (url, body, headers) => {
    captured.push({ method: 'GET', url, body, headers });
    return { status: 200, headers: {}, data: { ok: 'get' } };
  };
  request.post = async (url, body, headers) => {
    captured.push({ method: 'POST', url, body, headers });
    return { status: 200, headers: {}, data: { ok: 'post' } };
  };

  try {
    await pay.request('get', '/v3/custom/query?foo=1');
    await pay.request('POST', '/v3/custom/create', { hello: 'world' }, { 'Wechatpay-Serial': 'SERIAL_X' });
    await pay.request('POST', '/v3/custom/empty-body');

    assert.equal(captured.length, 3);
    assert.equal(verifyRequestAuth('GET', captured[0].url, '', captured[0].headers.Authorization), true);

    assert.equal(captured[1].headers['Wechatpay-Serial'], 'SERIAL_X');
    assert.equal(verifyRequestAuth('POST', captured[1].url, captured[1].body, captured[1].headers.Authorization), true);

    // 无请求体 POST 签名时 body 应为空串而非 "undefined" 或 '""'
    const { nonce_str, signature, timestamp } = parseAuthorization(captured[2].headers.Authorization);
    const emptyMsg = `POST\n/v3/custom/empty-body\n${timestamp}\n${nonce_str}\n\n`;
    const ok = crypto.createVerify('RSA-SHA256').update(emptyMsg, 'utf-8').verify(merchantKeys.publicKey, signature, 'base64');
    assert.equal(ok, true);
  } finally {
    request.get = originalGet;
    request.post = originalPost;
  }
});

test('getAppPayParams 与 appPaySign 生成符合微信规范的 App 调起支付签名参数', async () => {
  const pay = createPayInstance();
  const originalPost = request.post;

  request.post = async () => ({
    status: 200,
    headers: {},
    data: { prepay_id: 'wx_prepay_app_123456' },
  });

  try {
    const params = await pay.appPaySign('ORDER_APP_1', 9900, 'App测试商品');
    assert.equal(params.appid, 'wx_test_appid');
    assert.equal(params.partnerid, '1900000001');
    assert.equal(params.prepayid, 'wx_prepay_app_123456');
    assert.equal(params.package, 'Sign=WXPay');
    assert.match(params.noncestr, /^[0-9a-zA-Z]{32}$/);
    assert.match(params.timestamp, /^\d{10}$/);

    const signStr = `${params.appid}\n${params.timestamp}\n${params.noncestr}\n${params.prepayid}\n`;
    const verified = crypto
      .createVerify('RSA-SHA256')
      .update(signStr, 'utf-8')
      .verify(merchantKeys.publicKey, params.sign, 'base64');
    assert.equal(verified, true);
  } finally {
    request.post = originalPost;
  }
});

test('parseNotify 一站式完成大小写请求头兼容、验签与 AES-256-GCM 解密', () => {
  const pay = createPayInstance();
  const aad = 'transaction';
  const iv = 'abcdef123456';
  const businessData = { out_trade_no: 'ORDER_NOTIFY_1', trade_state: 'SUCCESS', amount: { total: 500 } };

  const cipher = crypto.createCipheriv('aes-256-gcm', API_KEY_V3, iv);
  cipher.setAAD(Buffer.from(aad, 'utf-8'));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(businessData), 'utf-8'), cipher.final()]);
  const ciphertext = Buffer.concat([encrypted, cipher.getAuthTag()]).toString('base64');

  const rawBody = JSON.stringify({
    id: 'EV-NOTIFY-001',
    event_type: 'TRANSACTION.SUCCESS',
    resource: {
      algorithm: 'AEAD_AES_256_GCM',
      ciphertext,
      associated_data: aad,
      nonce: iv,
    },
  });

  const timestamp = '1700000123';
  const nonce = 'notify_nonce_999';
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(`${timestamp}\n${nonce}\n${rawBody}\n`, 'utf-8')
    .sign(platformKeys.privateKey, 'base64');

  const result = pay.parseNotify(
    {
      'Wechatpay-Signature': signature,
      'Wechatpay-Timestamp': timestamp,
      'Wechatpay-Nonce': nonce,
    },
    rawBody
  );

  assert.equal(result.event.id, 'EV-NOTIFY-001');
  assert.deepEqual(result.data, businessData);

  // 篡改报文应直接抛错
  assert.throws(
    () =>
      pay.parseNotify(
        {
          'wechatpay-signature': signature,
          'wechatpay-timestamp': timestamp,
          'wechatpay-nonce': nonce,
        },
        rawBody.replace('EV-NOTIFY-001', 'EV-FAKE')
      ),
    /签名验证失败/
  );
});

test('新版商家转账：发起、按商户/微信单号查询与撤销', async () => {
  const pay = createPayInstance();
  const calls = [];
  const originalGet = request.get;
  const originalPost = request.post;

  request.get = async (url, body, headers) => {
    calls.push({ method: 'GET', url, body, headers });
    return { status: 200, headers: {}, data: { state: 'WAIT_USER_CONFIRM' } };
  };
  request.post = async (url, body, headers) => {
    calls.push({ method: 'POST', url, body, headers });
    return { status: 200, headers: {}, data: { transfer_bill_no: 'WX_BILL_001' } };
  };

  try {
    const input = {
      out_bill_no: 'MCH_BILL_001',
      transfer_scene_id: '1000',
      openid: 'openid_new_1',
      user_name: '李四',
      transfer_amount: 250000,
      transfer_remark: '新版转账测试',
      transfer_scene_report_infos: [{ info_type: '活动名称', info_content: '拉新奖励' }],
    };

    await pay.createTransferBill(input);
    await pay.getTransferBillByOutBillNo('MCH_BILL_001');
    await pay.getTransferBillByNo('WX_BILL_001');
    await pay.cancelTransferBill('MCH_BILL_001');

    // 原输入对象不被篡改
    assert.equal(input.user_name, '李四');

    // 1. 发起转账：加密 user_name + Wechatpay-Serial + 签名正确
    assert.equal(calls[0].url, '/v3/fund-app/mch-transfer/transfer-bills');
    assert.equal(calls[0].body.appid, 'wx_test_appid');
    assert.equal(calls[0].headers['Wechatpay-Serial'], 'PLATFORM_SERIAL_NO_456');
    const decryptedName = crypto
      .privateDecrypt(
        {
          key: platformKeys.privateKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: 'sha1',
        },
        Buffer.from(calls[0].body.user_name, 'base64')
      )
      .toString('utf-8');
    assert.equal(decryptedName, '李四');
    assert.equal(verifyRequestAuth('POST', calls[0].url, calls[0].body, calls[0].headers.Authorization), true);

    // 2. 按商户单号查询
    assert.equal(calls[1].url, '/v3/fund-app/mch-transfer/transfer-bills/out-bill-no/MCH_BILL_001');
    assert.equal(verifyRequestAuth('GET', calls[1].url, '', calls[1].headers.Authorization), true);

    // 3. 按微信单号查询
    assert.equal(calls[2].url, '/v3/fund-app/mch-transfer/transfer-bills/transfer-bill-no/WX_BILL_001');
    assert.equal(verifyRequestAuth('GET', calls[2].url, '', calls[2].headers.Authorization), true);

    // 4. 撤销转账（无请求体 POST）
    assert.equal(calls[3].url, '/v3/fund-app/mch-transfer/transfer-bills/out-bill-no/MCH_BILL_001/cancel');
    const { nonce_str, signature, timestamp } = parseAuthorization(calls[3].headers.Authorization);
    const cancelMsg = `POST\n${calls[3].url}\n${timestamp}\n${nonce_str}\n\n`;
    const cancelOk = crypto
      .createVerify('RSA-SHA256')
      .update(cancelMsg, 'utf-8')
      .verify(merchantKeys.publicKey, signature, 'base64');
    assert.equal(cancelOk, true);
  } finally {
    request.get = originalGet;
    request.post = originalPost;
  }
});
