# wx_pay_v3说明文档

## 前言

暂时对接了部分使用频率比较高的接口，如果在使用中发现问题，可`📮wx.open@qq.com`邮箱联系我

<br />

## 安装

```bash
npm install @chenbz/wx_pay_v3
```

<br />

## 实例化

```js
import WxPayV3 from "@chenbz/wx_pay_v3";

const payConfig = {
  appId: "", // 应用ID
  mchId: "", // 商户ID
  apiKeyV3: "", // API_v3密钥
  serialNo: "", // 商户API证书序列号
  privateKey: "", // 商户API证书私钥
  publicKey: "", // 微信支付平台证书公钥（或微信支付公钥，非商户API证书公钥）
  platformPublicKey: "", // 可选：微信支付平台证书公钥（优先级高于 publicKey）
  platformCertSerialNo: "", // 可选：微信支付平台证书序列号（转账加密 user_name 时自动带入 Wechatpay-Serial 头）
  payNotifyUrl: "", // 支付回调地址
  refundNotifyUrl: "", // 退款回调地址
};

const wxPay = new WxPayV3(payConfig);
```

<br />

## 参数说明

| 属性                 | 描述                                   | 指引                                                                                                   |
| -------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| appId                | 应用ID                                 | [🌈 直达链接](https://pay.weixin.qq.com/index.php/extend/merchant_appid/mapay_platform/account_manage) |
| mchId                | 商户号ID                               | [🌈 直达链接](https://pay.weixin.qq.com/index.php/extend/pay_setting)                                  |
| apiKeyV3             | API_v3密钥                             | [🌈 直达链接](https://pay.weixin.qq.com/index.php/core/cert/api_cert)                                  |
| serialNo             | 商户API证书序列号                      | [🌈 官方教程](https://kf.qq.com/faq/161222NneAJf161222U7fARv.html)                                     |
| privateKey           | 商户API证书私钥                        | [🌈 官方教程](https://kf.qq.com/faq/161222NneAJf161222U7fARv.html)                                     |
| publicKey            | 微信支付平台证书公钥（或微信支付公钥） | 用于回调验签与敏感信息加密，可通过 `getCertificates()` 获取并解密得到，**不是**商户自己的 API 证书公钥 |
| platformPublicKey    | 微信支付平台证书公钥（可选）           | 语义更明确的别名，若同时传入则优先于 `publicKey`                                                       |
| platformCertSerialNo | 微信支付平台证书序列号（可选）         | 商家转账加密 `user_name` 时自动作为 `Wechatpay-Serial` 请求头发送                                      |
| payNotifyUrl         | 支付回调地址                           | 开发者自行开发                                                                                         |
| refundNotifyUrl      | 退款回调地址                           | 开发者自行开发                                                                                         |

<br />

## 函数列表

| 函数名称                       | 描述                                       |
| ------------------------------ | ------------------------------------------ |
| createSignature                | 生成签名                                   |
| getAuthorization               | 请求头token                                |
| request                        | 通用已签名请求入口（调用任意微信支付V3接口） |
| verifySignature                | 验证签名（用于验证回调消息签名）           |
| encryptSensitiveData           | 加密敏感信息（RSAES-OAEP SHA-1）           |
| decryptAES                     | 解密AES（用于解密回调消息主体）            |
| parseNotify                    | 一站式回调解析（自动验签 + 解密）          |
| createOrderNo                  | 生成订单号（使用uuid确保唯一性）           |
| jsApi                          | jsApi                                      |
| jsApiPay                       | jsApi支付                                  |
| wmpPay                         | 微信小程序支付                             |
| h5Pay                          | h5支付                                     |
| nativePay                      | native支付                                 |
| appPay                         | app支付（获取 prepay_id）                  |
| getAppPayParams                | 生成 App 端调起微信支付签名参数            |
| appPaySign                     | App 下单并直接返回客户端调起支付签名参数   |
| getOrderByTransactionId        | 根据微信支付订单号查询                     |
| getOrderByOutTradeNo           | 根据商户订单号查询                         |
| closeOrderByOutTradeNo         | 关闭订单                                   |
| refundDomesticByTransactionId  | 根据"微信支付订单号"退款                   |
| refundDomesticByOutTradeNo     | 根据"商户订单号"退款                       |
| getRefundDomesticByOutRefundNo | 查询单笔退款                               |
| getTradeBill                   | 获取申请交易账单                           |
| getFundFlowBill                | 获取申请资金账单                           |
| downloadTradeBill              | 下载申请交易账单                           |
| downloadFundFlowBill           | 下载申请资金账单                           |
| transferBatches                | 发起商户转账（旧版批次接口）               |
| createTransferBill             | 发起新版商家转账（用户确认收款模式）       |
| getTransferBillByOutBillNo     | 根据商户单号查询新版商家转账单             |
| getTransferBillByNo            | 根据微信转账单号查询新版商家转账单         |
| cancelTransferBill             | 撤销新版商家转账单                         |
| getCertificates                | 获取平台证书列表                           |

<br />

## 函数说明

### request(通用已签名请求入口)

##### 使用场景

用于调用 SDK 尚未单独封装的任意微信支付 V3 接口（如分账、合单支付、代金券等），自动生成 `Authorization` 签名请求头。

##### 参数

| 参数         | 描述       | 说明                                                             |
| ------------ | ---------- | ---------------------------------------------------------------- |
| method       | 请求方法   | `GET` / `POST` / `PUT` / `DELETE`                                |
| url          | 接口路径   | 以 `/v3/` 开头，GET 查询参数直接拼在 url 中                      |
| data         | 请求体     | 🔍可选，`POST` / `PUT` / `DELETE` 时传入对象，无请求体可不传     |
| extraHeaders | 附加请求头 | 🔍可选，例如 `{ "Wechatpay-Serial": "平台证书序列号或公钥ID" }`  |

##### 使用示例

```js
// 查询剩余待分账金额（示例）
const res = await wxPay.request("GET", `/v3/profitsharing/transactions/${transactionId}/amounts`);

// 发起 POST 请求并附带自定义请求头
const res2 = await wxPay.request(
  "POST",
  "/v3/profitsharing/orders",
  { appid: "wx...", transaction_id: "...", out_order_no: wxPay.createOrderNo(), receivers: [] },
  { "Wechatpay-Serial": "PLATFORM_SERIAL_NO" }
);
```

<br />

### parseNotify(一站式回调解析)

##### 使用场景

收到支付回调、退款回调、商家转账回调时，一步完成**验签 + AES-256-GCM 解密**，验签失败直接抛出错误。

##### 参数

| 参数              | 描述             | 说明                                                                |
| ----------------- | ---------------- | ------------------------------------------------------------------- |
| headers           | HTTP 请求头对象  | 自动兼容大小写键名（如 `Wechatpay-Signature` / `wechatpay-signature`） |
| rawBody           | 回调原始请求体   | **强烈推荐传原始字符串 `rawBody`**，兼容传入 object                 |
| platformPublicKey | 微信支付平台公钥 | 🔍可选，不传则默认使用配置中的 `platformPublicKey \|\| publicKey`    |

##### 使用示例

```js
// 自动验签并解密回调业务数据
const { event, data } = wxPay.parseNotify(ctx.request.headers, ctx.request.rawBody);

console.log(event.event_type); // 如 TRANSACTION.SUCCESS
console.log(data); // 解密后的订单/退款/转账业务对象
```

<br />

### verifySignature(验证签名)

##### 使用场景

用于验证`支付回调`和`退款回调`是否来自官方，强烈建议！！回调均验证

##### 参数

| 参数              | 描述             | 说明                                                                        |
| ----------------- | ---------------- | --------------------------------------------------------------------------- |
| signature         | 签名             | http请求头['wechatpay-signature']                                           |
| timestamp         | 时间戳           | http请求头['wechatpay-timestamp']                                           |
| nonce             | 随机字符串       | http请求头['wechatpay-nonce']                                               |
| data              | 回调原始请求体   | **强烈推荐传原始字符串 `rawBody`**，避免重新序列化导致验签失败；兼容 object |
| platformPublicKey | 微信支付平台公钥 | 🔍可选，不传则默认使用配置中的 `platformPublicKey \|\| publicKey`           |

##### 使用示例

```js
// 不同框架获取请求头和原始请求体的方式不同，示例使用的框架是egg

const signature = ctx.request.header["wechatpay-signature"];
const timestamp = ctx.request.header["wechatpay-timestamp"];
const nonce = ctx.request.header["wechatpay-nonce"];
const rawBody = ctx.request.rawBody; // 推荐直接传原始报文字符串

wxPay.verifySignature(signature, timestamp, nonce, rawBody); // true
```

<br />

### encryptSensitiveData(加密敏感信息)

##### 使用场景

使用微信支付平台证书公钥对敏感字段（如收款用户姓名 `user_name`）做 RSAES-OAEP (SHA-1) 加密，返回 Base64 密文。`transferBatches` 已内置自动调用，一般无需手动调用。

##### 参数

| 参数              | 描述             | 说明                                                              |
| ----------------- | ---------------- | ----------------------------------------------------------------- |
| plaintext         | 敏感信息明文     | 字符串                                                            |
| platformPublicKey | 微信支付平台公钥 | 🔍可选，不传则默认使用配置中的 `platformPublicKey \|\| publicKey` |

##### 使用示例

```js
const cipherText = wxPay.encryptSensitiveData("张三");
```

<br />

### decryptAES(解密AES)

##### 使用场景

用于解密`支付回调`和`退款回调`

##### 示例：支付成功结果通知

```json
{
  "id": "EV-2018022511223320873",
  "create_time": "2015-05-20T13:29:35+08:00",
  "resource_type": "encrypt-resource",
  "event_type": "TRANSACTION.SUCCESS",
  "summary": "支付成功",
  "resource": {
    "original_type": "transaction",
    "algorithm": "AEAD_AES_256_GCM",
    "ciphertext": "",
    "associated_data": "",
    "nonce": ""
  }
}
```

##### 参数

| 参数       | 描述                  | 说明                     |
| ---------- | --------------------- | ------------------------ |
| cipherText | 密文                  | resource.ciphertext      |
| add        | associated_data字符串 | resource.associated_data |
| iv         | nonce字符串           | resource.nonce           |

##### 使用示例

```js
// 示例使用的框架是egg

const data = ctx.request.body;

const {
  ciphertext: cipherText,
  associated_data: add,
  nonce: iv,
} = data.resource;

wxPay.decryptAES(cipherText, add, iv);
```

<br />

### createOrderNo(生成订单号[使用uuid确保唯一性])

##### 使用场景

生成订单号

##### 参数

null

##### 使用示例

```js
wxPay.createOrderNo(); // s3r6a23m8d124dcaa12f2c862c82117e
```

<br />

### jsApiPay(jsApi支付)

##### 使用场景

JsSDk支付

##### 参数

| 参数        | 描述                            | 说明                            |
| ----------- | ------------------------------- | ------------------------------- |
| outTradeNo  | 商户订单号                      | 可调用"createOrderNo()"方法生成 |
| payerOpenId | 用户在直连商户appId下的唯一标识 | openid                          |
| amountTotal | 订单总金额(单位:分)             |                                 |
| description | 商品描述                        |                                 |
| options     | 可覆盖已有参数                  | 🔍可选                          |

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const payerOpenId = "";
const amountTotal = 1;
const description = "测试商品";

wxPay
  .jsApiPay(outTradeNo, payerOpenId, amountTotal, description)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### wmpPay(微信小程序支付)

##### 使用场景

微信小程序支付

##### 参数

| 参数        | 描述                            | 说明                            |
| ----------- | ------------------------------- | ------------------------------- |
| outTradeNo  | 商户订单号                      | 可调用"createOrderNo()"方法生成 |
| payerOpenId | 用户在直连商户appId下的唯一标识 | openid                          |
| amountTotal | 订单总金额(单位:分)             |                                 |
| description | 商品描述                        |                                 |
| options     | 可覆盖已有参数                  | 🔍可选                          |

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const payerOpenId = "";
const amountTotal = 1;
const description = "测试商品";

wxPay
  .wmpPay(outTradeNo, payerOpenId, amountTotal, description)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### h5Pay(h5支付)

##### 使用场景

h5支付

##### 参数

| 参数          | 描述                                          | 说明                            |
| ------------- | --------------------------------------------- | ------------------------------- |
| outTradeNo    | 商户订单号                                    | 可调用"createOrderNo()"方法生成 |
| amountTotal   | 订单总金额(单位:分)                           |                                 |
| description   | 商品描述                                      |                                 |
| payerClientIp | 用户的客户端IP,支持IPv4和IPv6两种格式的IP地址 |                                 |
| options       | 可覆盖已有参数                                | 🔍可选                          |

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const amountTotal = 1;
const description = "测试商品";
const payerClientIp = "127.0.0.1";

wxPay
  .h5Pay(outTradeNo, amountTotal, description, payerClientIp)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### nativePay(native支付)

##### 使用场景

native支付

##### 参数

| 参数        | 描述                | 说明                            |
| ----------- | ------------------- | ------------------------------- |
| outTradeNo  | 商户订单号          | 可调用"createOrderNo()"方法生成 |
| amountTotal | 订单总金额(单位:分) |                                 |
| description | 商品描述            |                                 |
| options     | 可覆盖已有参数      | 🔍可选                          |

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const amountTotal = 1;
const description = "测试商品";

wxPay
  .nativePay(outTradeNo, amountTotal, description)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### appPay(app支付)

##### 使用场景

appPay

##### 参数

| 参数        | 描述                | 说明                            |
| ----------- | ------------------- | ------------------------------- |
| outTradeNo  | 商户订单号          | 可调用"createOrderNo()"方法生成 |
| amountTotal | 订单总金额(单位:分) |                                 |
| description | 商品描述            |                                 |
| options     | 可覆盖已有参数      | 🔍可选                          |

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const amountTotal = 1;
const description = "测试商品";

wxPay
  .appPay(outTradeNo, amountTotal, description)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### appPaySign / getAppPayParams(App 下单并生成调起支付签名参数)

##### 使用场景

`appPaySign` 会先调用 `appPay` 获取 `prepay_id`，再自动按微信 App 支付规范签名并返回客户端拉起微信支付所需的完整参数（`appid`、`partnerid`、`prepayid`、`package: "Sign=WXPay"`、`noncestr`、`timestamp`、`sign`）。如果手里已有 `prepay_id`，可直接调用 `wxPay.getAppPayParams(prepayId)`。

##### 使用示例

```js
const outTradeNo = wxPay.createOrderNo();
const amountTotal = 1;
const description = "测试商品";

// 一步下单并拿到 App 端调起支付所需的完整签名参数
const appPayParams = await wxPay.appPaySign(outTradeNo, amountTotal, description);
console.log(appPayParams);

// 或针对已有的 prepay_id 单独生成签名参数
const params = wxPay.getAppPayParams("wx201410272009395522657a690389285100");
```

<br />

### getOrderByTransactionId(根据微信支付订单号查询)

##### 使用场景

订单查询

##### 参数

| 参数          | 描述           | 说明                         |
| ------------- | -------------- | ---------------------------- |
| transactionId | 微信支付订单号 | 支付成功后由微信支付生成返回 |

##### 使用示例

```js
const transactionId = "";

wxPay
  .getOrderByTransactionId(transactionId)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### getOrderByOutTradeNo(根据商户订单号查询)

##### 使用场景

订单查询

##### 参数

| 参数       | 描述                   | 说明                                      |
| ---------- | ---------------------- | ----------------------------------------- |
| outTradeNo | 下单的时候由商户号生成 | 前面使用`wxPay.createOrderNo()`生成的订单号 |

##### 使用示例

```js
const outTradeNo = "";

wxPay
  .getOrderByOutTradeNo(outTradeNo)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### closeOrderByOutTradeNo(关闭订单)

##### 使用场景

关闭订单

##### 参数

| 参数       | 描述                   | 说明                                      |
| ---------- | ---------------------- | ----------------------------------------- |
| outTradeNo | 下单的时候由商户号生成 | 前面使用`wxPay.createOrderNo()`生成的订单号 |

##### 使用示例

```js
const outTradeNo = "";

wxPay
  .closeOrderByOutTradeNo(outTradeNo)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### refundDomesticByTransactionId(根据"微信支付订单号"退款)

##### 使用场景

退款

##### 参数

| 参数          | 描述           | 说明                            |
| ------------- | -------------- | ------------------------------- |
| transactionId | 微信支付订单号 | 支付成功后由微信支付生成返回    |
| outRefundNo   | 商户退款单号   | 可调用"createOrderNo()"方法生成 |
| amountTotal   | 原订单金额     | 原支付交易的订单总金额          |
| amountRefund  | 退款金额       | 不能超过原订单支付金额          |
| options       | 可覆盖已有参数 | 🔍可选                          |

##### 使用示例

```js
const transactionId = "";
const outRefundNo = wxPay.createOrderNo();
const amountTotal = 1;
const amountRefund = 1;

wxPay
  .refundDomesticByTransactionId(
    transactionId,
    outRefundNo,
    amountTotal,
    amountRefund,
  )
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### refundDomesticByOutTradeNo(根据"商户订单号"退款)

##### 使用场景

退款

##### 参数

| 参数         | 描述           | 说明                                      |
| ------------ | -------------- | ----------------------------------------- |
| outTradeNo   | 商户订单号     | 前面使用`wxPay.createOrderNo()`生成的订单号 |
| outRefundNo  | 商户退款单号   | 可调用"createOrderNo()"方法生成           |
| amountTotal  | 原订单金额     | 原支付交易的订单总金额                    |
| amountRefund | 退款金额       | 不能超过原订单支付金额                    |
| options      | 可覆盖已有参数 | 🔍可选                                    |

##### 使用示例

```js
const outTradeNo = "";
const outRefundNo = wxPay.createOrderNo();
const amountTotal = 1;
const amountRefund = 1;

wxPay
  .refundDomesticByOutTradeNo(
    outTradeNo,
    outRefundNo,
    amountTotal,
    amountRefund,
  )
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### getRefundDomesticByOutRefundNo(查询单笔退款)

##### 使用场景

查询单笔退款

##### 参数

| 参数        | 描述         | 说明 |
| ----------- | ------------ | ---- |
| outRefundNo | 商户退款单号 |      |

##### 使用示例

```js
const outRefundNo = "";

wxPay
  .getRefundDomesticByOutRefundNo(outRefundNo)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### getTradeBill(获取申请交易账单)

##### 使用场景

获取申请交易账单

##### 参数

| 参数     | 描述     | 说明                       |
| -------- | -------- | -------------------------- |
| billDate | 账单日期 | 示例：2022-09-29           |
| billType | 账单类型 | ALL \|\| SUCCESS \|\| FUND |
| tarType  | 压缩类型 | GZIP                       |

##### 使用示例

```js
const billDate = "2022-09-29";
// [ALL：返回当日所有订单信息（不含充值退款订单）] [SUCCESS：返回当日成功支付的订单（不含充值退款订单）] [REFUND：返回当日退款订单（不含充值退款订单）]
const billType = "ALL";
const tarType = "GZIP";

wxPay
  .getTradeBill(billDate, billType, tarType)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### getTradeBill(获取申请资金账单)

##### 使用场景

获取申请交易账单

##### 参数

| 参数        | 描述         | 说明                           |
| ----------- | ------------ | ------------------------------ |
| billDate    | 账单日期     | 示例：2022-09-29               |
| accountType | 资金账户类型 | BASIC \|\| OPERATION \|\| FEES |
| tarType     | 压缩类型     | GZIP                           |

##### 使用示例

```js
const billDate = "2022-09-29";
// [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
const accountType = "BASIC";
const tarType = "GZIP";

wxPay
  .getFundFlowBill(billDate, accountType, tarType)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### downloadTradeBill(下载申请交易账单)

##### 使用场景

下载申请交易账单

##### 参数

| 参数     | 描述     | 说明                       |
| -------- | -------- | -------------------------- |
| billDate | 账单日期 | 示例：2022-09-29           |
| billType | 账单类型 | ALL \|\| SUCCESS \|\| FUND |
| tarType  | 压缩类型 | GZIP                       |

##### 使用示例

```js
const billDate = "2022-09-29";
// [ALL：返回当日所有订单信息（不含充值退款订单）] [SUCCESS：返回当日成功支付的订单（不含充值退款订单）] [REFUND：返回当日退款订单（不含充值退款订单）]
const billType = "ALL";
const tarType = "GZIP";

wxPay
  .downloadTradeBill(billDate, billType, tarType)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### downloadFundFlowBill(下载申请资金账单)

##### 使用场景

下载申请资金账单

##### 参数

| 参数        | 描述         | 说明                           |
| ----------- | ------------ | ------------------------------ |
| billDate    | 账单日期     | 示例：2022-09-29               |
| accountType | 资金账户类型 | BASIC \|\| OPERATION \|\| FEES |
| tarType     | 压缩类型     | GZIP                           |

##### 使用示例

```js
const billDate = "2022-09-29";
// [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
const accountType = "BASIC";
const tarType = "GZIP";

wxPay
  .downloadFundFlowBill(billDate, accountType, tarType)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### transferBatches(发起商户转账)

##### 使用场景

发起商户转账

##### 参数

| 参数               | 描述           | 说明                            |
| ------------------ | -------------- | ------------------------------- |
| outBatchNo         | 商户批次单号   | 可调用"createOrderNo()"方法生成 |
| batchName          | 批次名称       |                                 |
| batchRemark        | 批次备注       |                                 |
| transferDetailList | 转账明细列表   | 数组                            |
| options            | 可覆盖已有参数 | 🔍可选                          |

**transferDetailList属性说明**

| 属性            | 描述                                          | 说明                                                                                                                           |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| out_detail_no   | 商家明细单号                                  | 可调用"createOrderNo()"方法生成                                                                                                |
| transfer_amount | 转账金额(单位:分)                             |                                                                                                                                |
| transfer_remark | 转账备注                                      |                                                                                                                                |
| openid          | openid是微信用户在公众号appid下的唯一用户标识 | openid                                                                                                                         |
| user_name       | 收款用户姓名                                  | 明细转账金额 >= 2,000元时必填；直接传明文即可，SDK 会自动加密并附带 `Wechatpay-Serial` 请求头（需配置 `platformCertSerialNo`） |

##### 使用示例

```js
const outBatchNo = wxPay.createOrderNo();
const batchName = "活动1";
const batchRemark = "测试活动1转账";
const transferDetailList = [
  {
    out_detail_no: wxPay.createOrderNo(),
    transfer_amount: 1,
    transfer_remark: "中奖用户1",
    openid: "",
  },
];

wxPay
  .transferBatches(outBatchNo, batchName, batchRemark, transferDetailList)
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />

### createTransferBill(发起新版商家转账 - 用户确认收款模式)

##### 使用场景

微信支付新版商家转账（`/v3/fund-app/mch-transfer/transfer-bills`），适用于新开通商家转账功能的商户。

##### 参数

| 参数                        | 描述               | 说明                                                                                              |
| --------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| out_bill_no                 | 商户单号           | 可调用 `wxPay.createOrderNo()` 生成                                                               |
| transfer_scene_id           | 转账场景ID         | 例如 `"1000"`（现金营销）、`"1005"`（佣金报酬）等                                                 |
| openid                      | 收款用户 OpenID    | 商户 appid 下的用户唯一标识                                                                       |
| transfer_amount             | 转账金额(单位:分)  |                                                                                                   |
| transfer_remark             | 转账备注           |                                                                                                   |
| user_name                   | 收款用户姓名       | 🔍可选，金额 >= 2,000 元时必填；传明文即可，SDK 自动加密并附带 `Wechatpay-Serial` 头（需配 `platformCertSerialNo`） |
| transfer_scene_report_infos | 转账场景报备信息   | 🔍可选，数组 `[{ info_type, info_content }]`                                                      |
| notify_url                  | 回调通知地址       | 🔍可选，默认取配置中的 `payNotifyUrl`                                                             |
| appid                       | 应用 ID            | 🔍可选，默认取配置中的 `appId`                                                                    |

##### 使用示例

```js
const res = await wxPay.createTransferBill({
  out_bill_no: wxPay.createOrderNo(),
  transfer_scene_id: "1000",
  openid: "oUpF8uMuAJO_M2pxb1Q9zNjWeS6o",
  user_name: "张三", // 金额 >= 2000 元时必填，传明文即可
  transfer_amount: 100,
  transfer_remark: "活动奖励",
  transfer_scene_report_infos: [
    { info_type: "活动名称", info_content: "新用户有礼" },
    { info_type: "奖励说明", info_content: "注册即送红包" },
  ],
});
console.log(res);
```

<br />

### getTransferBillByOutBillNo / getTransferBillByNo / cancelTransferBill(新版商家转账查询与撤销)

##### 使用示例

```js
// 1. 按商户单号查询转账单
const bill1 = await wxPay.getTransferBillByOutBillNo(outBillNo);

// 2. 按微信转账单号查询转账单
const bill2 = await wxPay.getTransferBillByNo(transferBillNo);

// 3. 撤销转账单（用户在微信端确认收款前可撤销）
const cancelRes = await wxPay.cancelTransferBill(outBillNo);
```

<br />

### getCertificates(获取平台证书列表)

##### 使用场景

定期检查证书 => 提前更换证书

##### 参数

null

##### 使用示例

```js
wxPay
  .getCertificates()
  .then((res) => {
    console.log(res);
  })
  .catch((err) => {
    console.log(err);
  });
```

<br />
