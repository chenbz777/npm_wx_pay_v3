"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// 导入crypto
const crypto = require("crypto");
// 导入工具类
const utils_1 = require("./utils");
/**
 * [官方文档](https://pay.weixin.qq.com/wiki/doc/apiv3/index.shtml)
 */
class WxPayV3 {
    constructor(config) {
        this.config = {
            appId: '',
            mchId: '',
            apiKeyV3: '',
            serialNo: '',
            privateKey: '',
            publicKey: '',
            payNotifyUrl: '',
            refundNotifyUrl: '', // 退款对调地址
        };
        this.config = config;
    }
    /**
     * @desc 生成签名
     * @param data {object} 需要加密的参数
     * @return string
     * @author chenbz
     * @date 2022-09-28
     */
    createSignature(data) {
        const { privateKey } = this.config;
        let signatureStr = '';
        for (const key in data) {
            signatureStr += `${data[key]}\n`;
        }
        ;
        const signatureBase64 = crypto.createSign('RSA-SHA256').update(signatureStr, 'utf-8').sign(privateKey, 'base64');
        return signatureBase64;
    }
    /**
     * @desc 获取请求头token
     * @param method {string} 请求类型
     * @param url {string} 请求路径
     * @param body {object} 请求参数
     * @return promise
     * @author chenbz
     * @date 2022-09-28
     */
    getAuthorization(method = 'GET', url, body) {
        const { mchId, serialNo } = this.config;
        const upperMethod = method.toUpperCase();
        const timeStamp = utils_1.date.getTimestamp10();
        const nonceStr = utils_1.random.str(32);
        const signatureData = { method: upperMethod, url, timestamp: timeStamp, nonce_str: nonceStr };
        if (upperMethod === 'GET' || body === undefined || body === '') {
            signatureData.body = '';
        }
        else {
            signatureData.body = typeof body === 'string' ? body : JSON.stringify(body);
        }
        const signature = this.createSignature(signatureData);
        return `WECHATPAY2-SHA256-RSA2048 mchid="${mchId}",nonce_str="${nonceStr}",signature="${signature}",timestamp="${timeStamp}",serial_no="${serialNo}"`;
    }
    /**
     * @desc 通用已签名请求入口（用于调用 SDK 尚未封装的任意微信支付 V3 接口）
     * @param method {HttpMethod} 请求方法（GET / POST / PUT / DELETE）
     * @param url {string} 微信支付 V3 接口路径（以 /v3/ 开头，GET 参数直接拼在 url 中）
     * @param data {object | string} 可选，请求体参数（POST / PUT / DELETE 时传入）
     * @param extraHeaders {Record<string, string>} 可选，附加请求头（如 Wechatpay-Serial）
     * @return Promise<IResponse<T>>
     */
    request(method, url, data, extraHeaders) {
        const upperMethod = method.toUpperCase();
        const headers = Object.assign(Object.assign({}, extraHeaders), { Authorization: this.getAuthorization(upperMethod, url, data) });
        switch (upperMethod) {
            case 'GET':
                return utils_1.request.get(url, {}, headers);
            case 'POST':
                return utils_1.request.post(url, data, headers);
            case 'PUT':
                return utils_1.request.put(url, data, headers);
            case 'DELETE':
                return utils_1.request.destroy(url, data, headers);
            default:
                return Promise.reject(new Error(`不支持的请求方法: ${method}`));
        }
    }
    /**
     * @desc 验证签名
     * @param signature {string} 签名 => http请求头['wechatpay-signature']
     * @param timestamp {string} 时间戳 => http请求头['wechatpay-timestamp']
     * @param nonce {string} 随机字符串 => http请求头['wechatpay-nonce']
     * @param data {string | object} 回调原始请求体字符串（推荐 rawBody），兼容传入 object
     * @param platformPublicKey {string} 可选，微信支付平台证书公钥或微信支付公钥，不传则取 config.platformPublicKey || config.publicKey
     * @return boolean
     * @author chenbz
     * @date 2022-09-28
     */
    verifySignature(signature, timestamp, nonce, data, platformPublicKey) {
        const publicKey = platformPublicKey || this.config.platformPublicKey || this.config.publicKey;
        if (!publicKey) {
            throw new Error('缺少微信支付平台证书公钥（platformPublicKey / publicKey）');
        }
        const bodyStr = typeof data === 'string' ? data : JSON.stringify(data);
        const signatureStr = `${timestamp}\n${nonce}\n${bodyStr}\n`;
        return crypto.createVerify('RSA-SHA256')
            .update(signatureStr, 'utf-8')
            .verify(publicKey, signature, 'base64');
    }
    /**
     * @desc 使用微信支付平台证书公钥加密敏感信息（RSAES-OAEP with SHA-1）
     * @param plaintext {string} 明文字符串
     * @param platformPublicKey {string} 可选，微信支付平台证书公钥，不传则取 config.platformPublicKey || config.publicKey
     * @return string Base64 密文
     */
    encryptSensitiveData(plaintext, platformPublicKey) {
        const publicKey = platformPublicKey || this.config.platformPublicKey || this.config.publicKey;
        if (!publicKey) {
            throw new Error('缺少微信支付平台证书公钥（platformPublicKey / publicKey），无法加密敏感信息');
        }
        return crypto.publicEncrypt({
            key: publicKey,
            padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha1',
        }, Buffer.from(plaintext, 'utf-8')).toString('base64');
    }
    /**
     * @desc 解密AES
     * @param cipherText {string} 密文（Base64）
     * @param add {string} associated_data字符串
     * @param iv {string} nonce字符串
     * @return Record<string, any> | string
     * @author chenbz
     * @date 2022-09-28
     */
    decryptAES(cipherText, add, iv) {
        const { apiKeyV3 } = this.config;
        const ciphertext = Buffer.from(cipherText, 'base64');
        const authTag = ciphertext.subarray(ciphertext.length - 16);
        const data = ciphertext.subarray(0, ciphertext.length - 16);
        const decipher = crypto.createDecipheriv('aes-256-gcm', apiKeyV3, iv);
        decipher.setAuthTag(authTag);
        decipher.setAAD(Buffer.from(add, 'utf-8'));
        let decryptedText = decipher.update(data, undefined, 'utf-8');
        decryptedText += decipher.final('utf-8');
        try {
            return JSON.parse(decryptedText);
        }
        catch (e) {
            return decryptedText;
        }
    }
    /**
     * @desc 一站式解析微信支付/退款/转账回调（自动验签 + AES-256-GCM 解密）
     * @param headers {INotifyHeaders} HTTP 回调请求头（兼容大小写键名）
     * @param rawBody {string | object} 回调原始请求体字符串（强烈推荐传 rawBody，兼容 object）
     * @param platformPublicKey {string} 可选，微信支付平台证书公钥或微信支付公钥
     * @return INotifyResult<T> 包含外层事件 event 与解密后的业务数据 data
     */
    parseNotify(headers, rawBody, platformPublicKey) {
        const normalizedHeaders = {};
        for (const key of Object.keys(headers || {})) {
            const value = headers[key];
            normalizedHeaders[key.toLowerCase()] = Array.isArray(value) ? value[0] : (value || '');
        }
        const signature = normalizedHeaders['wechatpay-signature'];
        const timestamp = normalizedHeaders['wechatpay-timestamp'];
        const nonce = normalizedHeaders['wechatpay-nonce'];
        if (!signature || !timestamp || !nonce) {
            throw new Error('缺少必要的微信支付回调签名请求头（wechatpay-signature / wechatpay-timestamp / wechatpay-nonce）');
        }
        const isValid = this.verifySignature(signature, timestamp, nonce, rawBody, platformPublicKey);
        if (!isValid) {
            throw new Error('微信支付回调签名验证失败');
        }
        const event = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
        const resource = event && event.resource;
        if (!resource || !resource.ciphertext || !resource.nonce) {
            throw new Error('微信支付回调报文缺少 resource 加密字段');
        }
        const data = this.decryptAES(resource.ciphertext, resource.associated_data || '', resource.nonce);
        return { event, data };
    }
    /**
     * @desc 生成订单号(使用uuid确保唯一性)
     * @return string
     * @author chenbz
     * @date 2022-09-28
     */
    createOrderNo() {
        return crypto.randomUUID().replace(/-/g, '');
    }
    /**
     * @desc jsAPI
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param payerOpenId {string} 用户在直连商户appId下的唯一标识 => openId
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    jsApi(outTradeNo, payerOpenId, amountTotal, description, options) {
        const { appId, mchId, payNotifyUrl } = this.config;
        const url = '/v3/pay/transactions/jsapi';
        const data = {
            appid: appId,
            mchid: mchId,
            out_trade_no: outTradeNo,
            description,
            notify_url: payNotifyUrl,
            amount: {
                total: amountTotal,
                currency: 'CNY'
            },
            payer: {
                openid: payerOpenId,
            }
        };
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc jsApi支付
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param payerOpenId {string} 用户在直连商户appId下的唯一标识 => openId
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    jsApiPay(outTradeNo, payerOpenId, amountTotal, description, options) {
        return __awaiter(this, void 0, void 0, function* () {
            const { appId } = this.config;
            const timeStamp = utils_1.date.getTimestamp10();
            const nonceStr = utils_1.random.str(32);
            const { data: { prepay_id: prepayId } } = yield this.jsApi(outTradeNo, payerOpenId, amountTotal, description, options);
            const signatureData = {
                appId,
                timeStamp,
                nonceStr,
                package: `prepay_id=${prepayId}`,
            };
            return {
                appId,
                timeStamp,
                nonceStr,
                package: `prepay_id=${prepayId}`,
                signType: 'RSA',
                paySign: this.createSignature(signatureData),
            };
        });
    }
    /**
     * @desc 微信小程序支付
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param payerOpenId {string} 用户在直连商户appId下的唯一标识 => openId
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    wmpPay(outTradeNo, payerOpenId, amountTotal, description, options) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.jsApiPay(outTradeNo, payerOpenId, amountTotal, description, options);
        });
    }
    /**
     * @desc h5支付
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param payerClientIp {string} 用户的客户端IP,支持IPv4和IPv6两种格式的IP地址。
     * @param options {any} 选项 => 可覆盖已有参数
     * @return string
     * @author chenbz
     * @date 2022-09-28
     */
    h5Pay(outTradeNo, amountTotal, description, payerClientIp = '127.0.0.1', options) {
        const { appId, mchId, payNotifyUrl } = this.config;
        const url = '/v3/pay/transactions/h5';
        const data = {
            appid: appId,
            mchid: mchId,
            out_trade_no: outTradeNo,
            description,
            notify_url: payNotifyUrl,
            amount: {
                total: amountTotal,
                currency: 'CNY'
            },
            scene_info: {
                payer_client_ip: payerClientIp,
                h5_info: {
                    type: 'Wap'
                }
            }
        };
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc native支付
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return Promise<IResponse<{ code_url: string }>>
     * @author chenbz
     * @date 2022-09-28
     */
    nativePay(outTradeNo, amountTotal, description, options) {
        const { appId, mchId, payNotifyUrl } = this.config;
        const url = '/v3/pay/transactions/native';
        const data = {
            appid: appId,
            mchid: mchId,
            out_trade_no: outTradeNo,
            description,
            notify_url: payNotifyUrl,
            amount: {
                total: amountTotal,
                currency: 'CNY'
            },
        };
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc app支付
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return Promise<IResponse<{ prepay_id: string }>>
     * @author chenbz
     * @date 2022-09-28
     */
    appPay(outTradeNo, amountTotal, description, options) {
        const { appId, mchId, payNotifyUrl } = this.config;
        const url = '/v3/pay/transactions/app';
        const data = {
            appid: appId,
            mchid: mchId,
            out_trade_no: outTradeNo,
            description,
            notify_url: payNotifyUrl,
            amount: {
                total: amountTotal,
                currency: 'CNY'
            },
        };
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc 生成 App 端调起微信支付所需的完整签名参数
     * @param prepayId {string} 预支付交易会话ID（由 appPay 接口返回）
     * @return IAppPayParams
     */
    getAppPayParams(prepayId) {
        const { appId, mchId } = this.config;
        const timeStamp = utils_1.date.getTimestamp10();
        const nonceStr = utils_1.random.str(32);
        const signatureData = {
            appId,
            timeStamp,
            nonceStr,
            prepayId,
        };
        return {
            appid: appId,
            partnerid: mchId,
            prepayid: prepayId,
            package: 'Sign=WXPay',
            noncestr: nonceStr,
            timestamp: timeStamp,
            sign: this.createSignature(signatureData),
        };
    }
    /**
     * @desc App 下单并直接返回客户端调起微信支付的签名参数
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return Promise<IAppPayParams>
     */
    appPaySign(outTradeNo, amountTotal, description, options) {
        return __awaiter(this, void 0, void 0, function* () {
            const { data: { prepay_id: prepayId } } = yield this.appPay(outTradeNo, amountTotal, description, options);
            return this.getAppPayParams(prepayId);
        });
    }
    /**
     * @desc 根据微信支付订单号查询
     * @param transactionId {string} 微信支付订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getOrderByTransactionId(transactionId) {
        const { mchId } = this.config;
        const url = `/v3/pay/transactions/id/${transactionId}?mchid=${mchId}`;
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
    /**
     * @desc 根据商户订单号查询
     * @param outTradeNo {string} 商户订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getOrderByOutTradeNo(outTradeNo) {
        const { mchId } = this.config;
        const url = `/v3/pay/transactions/out-trade-no/${outTradeNo}?mchid=${mchId}`;
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
    /**
     * @desc 关闭订单
     * @param outTradeNo {string} 商户订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    closeOrderByOutTradeNo(outTradeNo) {
        const { mchId } = this.config;
        const url = `/v3/pay/transactions/out-trade-no/${outTradeNo}/close`;
        const postData = {
            mchid: mchId
        };
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc 退款
     * @param refundWay {IRefundWay} 退款方式 => 微信支付订单号 || 商户订单号
     * @param outRefundNo {string} 商户退款单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 原订单金额(单位:分)
     * @param amountRefund {number} 退款金额(单位:分)
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    refundDomestic(refundWay, outRefundNo, amountTotal, amountRefund, options) {
        const { refundNotifyUrl } = this.config;
        const url = '/v3/refund/domestic/refunds';
        const data = Object.assign(Object.assign({}, refundWay), { out_refund_no: outRefundNo, notify_url: refundNotifyUrl, amount: {
                refund: amountRefund,
                total: amountTotal,
                currency: 'CNY'
            } });
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc 根据"微信支付订单号"退款
     * @param transactionId {string} 微信支付订单号
     * @param outRefundNo {string} 商户退款单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 原订单金额(单位:分)
     * @param amountRefund {number} 退款金额(单位:分)
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    refundDomesticByTransactionId(transactionId, outRefundNo, amountTotal, amountRefund, options) {
        return this.refundDomestic({ transaction_id: transactionId }, outRefundNo, amountTotal, amountRefund, options);
    }
    /**
     * @desc 根据"商户订单号"退款
     * @param outTradeNo {string} 商户订单号
     * @param outRefundNo {string} 商户退款单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 原订单金额(单位:分)
     * @param amountRefund {number} 退款金额(单位:分)
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    refundDomesticByOutTradeNo(outTradeNo, outRefundNo, amountTotal, amountRefund, options) {
        return this.refundDomestic({ out_trade_no: outTradeNo }, outRefundNo, amountTotal, amountRefund, options);
    }
    /**
     * @desc 查询单笔退款
     * @param outRefundNo {string} 商户退款单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getRefundDomesticByOutRefundNo(outRefundNo) {
        const url = `/v3/refund/domestic/refunds/${outRefundNo}`;
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
    /**
     * @desc 获取申请交易账单
     * @param billDate {string} 账单日期
     * @param billType {string} 账单类型 => [ALL：返回当日所有订单信息（不含充值退款订单）] [SUCCESS：返回当日成功支付的订单（不含充值退款订单）] [REFUND：返回当日退款订单（不含充值退款订单）]
     * @param tarType {string} 压缩类型
     * @return object
     * @author chenbz
     * @date 2022-09-29
     */
    getTradeBill(billDate, billType = 'ALL', tarType = 'GZIP') {
        const url = `/v3/bill/tradebill?bill_date=${billDate}&bill_type=${billType}&tar_type=${tarType}`;
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
    /**
     * @desc 获取申请资金账单
     * @param billDate {string} 账单日期
     * @param accountType {string} 资金账户类型 => [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
     * @param tarType {string} 压缩类型
     * @return object
     * @author chenbz
     * @date 2022-09-29
     */
    getFundFlowBill(billDate, accountType = 'BASIC', tarType = 'GZIP') {
        const url = `/v3/bill/fundflowbill?bill_date=${billDate}&account_type=${accountType}&tar_type=${tarType}`;
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
    /**
     * @desc 下载申请交易账单
     * @param billDate {string} 账单日期
     * @param billType {string} 账单类型
     * @param tarType {string} 压缩类型
     * @return 账单文件的数据流
     * @author chenbz
     * @date 2022-09-29
     */
    downloadTradeBill(billDate, billType = 'ALL', tarType = 'GZIP') {
        return __awaiter(this, void 0, void 0, function* () {
            const tradeBill = yield this.getTradeBill(billDate, billType, tarType);
            const { data: { download_url: downloadUrl } } = tradeBill;
            const url = downloadUrl.replace('https://api.mch.weixin.qq.com', '');
            const headers = {
                Authorization: this.getAuthorization('GET', url),
            };
            return utils_1.request.get(url, {}, headers);
        });
    }
    /**
     * @desc 下载申请资金账单
     * @param billDate {string} 账单日期
     * @param accountType {string} 资金账户类型 => [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
     * @param tarType {string} 压缩类型
     * @return 账单文件的数据流
     * @author chenbz
     * @date 2022-09-29
     */
    downloadFundFlowBill(billDate, accountType = 'BASIC', tarType = 'GZIP') {
        return __awaiter(this, void 0, void 0, function* () {
            const fundFlowBill = yield this.getFundFlowBill(billDate, accountType, tarType);
            const { data: { download_url: downloadUrl } } = fundFlowBill;
            const url = downloadUrl.replace('https://api.mch.weixin.qq.com', '');
            const headers = {
                Authorization: this.getAuthorization('GET', url),
            };
            return utils_1.request.get(url, {}, headers);
        });
    }
    /**
     * @desc 发起商户转账
     * @param outBatchNo {string} 商户批次单号 => 可调用"createOrderNo()"方法生成
     * @param batchName {string} 批次名称
     * @param batchRemark {string} 批次备注
     * @param transferDetailList {ITransferDetailItem} 转账明细列表
     * @param options {any} 选项 => 可覆盖已有参数
     * @return object
     * @author chenbz
     * @date 2022-09-29
     */
    transferBatches(outBatchNo, batchName, batchRemark, transferDetailList, options) {
        const { appId, mchId, payNotifyUrl, platformCertSerialNo } = this.config;
        const url = '/v3/transfer/batches';
        const totalNum = transferDetailList.length;
        let totalAmount = 0;
        let hasEncryptedField = false;
        const processedDetailList = transferDetailList.map((transferDetail) => {
            totalAmount += Number(transferDetail.transfer_amount);
            if (transferDetail.user_name) {
                hasEncryptedField = true;
                return Object.assign(Object.assign({}, transferDetail), { user_name: this.encryptSensitiveData(transferDetail.user_name) });
            }
            return Object.assign({}, transferDetail);
        });
        const data = {
            appid: appId,
            mchid: mchId,
            out_batch_no: outBatchNo,
            batch_name: batchName,
            batch_remark: batchRemark,
            total_amount: totalAmount,
            total_num: totalNum,
            notify_url: payNotifyUrl,
            transfer_detail_list: processedDetailList
        };
        const postData = Object.assign({}, data, options);
        const headers = {
            Authorization: this.getAuthorization('POST', url, postData),
        };
        if (hasEncryptedField && platformCertSerialNo) {
            headers['Wechatpay-Serial'] = platformCertSerialNo;
        }
        return utils_1.request.post(url, postData, headers);
    }
    /**
     * @desc 发起新版商家转账（用户确认收款模式）
     * @param params {ITransferBillParams} 转账参数（user_name 传明文即可，SDK 自动加密并附带 Wechatpay-Serial 头）
     * @return Promise<IResponse<any>>
     */
    createTransferBill(params) {
        const { appId, payNotifyUrl, platformCertSerialNo } = this.config;
        const url = '/v3/fund-app/mch-transfer/transfer-bills';
        const postData = Object.assign(Object.assign({ appid: appId }, (payNotifyUrl ? { notify_url: payNotifyUrl } : {})), params);
        const headers = {};
        if (postData.user_name) {
            postData.user_name = this.encryptSensitiveData(postData.user_name);
            if (platformCertSerialNo) {
                headers['Wechatpay-Serial'] = platformCertSerialNo;
            }
        }
        return this.request('POST', url, postData, headers);
    }
    /**
     * @desc 根据商户单号查询新版商家转账单
     * @param outBillNo {string} 商户单号
     * @return Promise<IResponse<any>>
     */
    getTransferBillByOutBillNo(outBillNo) {
        const url = `/v3/fund-app/mch-transfer/transfer-bills/out-bill-no/${outBillNo}`;
        return this.request('GET', url);
    }
    /**
     * @desc 根据微信转账单号查询新版商家转账单
     * @param transferBillNo {string} 微信转账单号
     * @return Promise<IResponse<any>>
     */
    getTransferBillByNo(transferBillNo) {
        const url = `/v3/fund-app/mch-transfer/transfer-bills/transfer-bill-no/${transferBillNo}`;
        return this.request('GET', url);
    }
    /**
     * @desc 撤销新版商家转账单（用户确认收款前可撤销）
     * @param outBillNo {string} 商户单号
     * @return Promise<IResponse<any>>
     */
    cancelTransferBill(outBillNo) {
        const url = `/v3/fund-app/mch-transfer/transfer-bills/out-bill-no/${outBillNo}/cancel`;
        return this.request('POST', url);
    }
    /**
     * @desc 获取平台证书列表
     * @return object
     * @author chenbz
     * @date 2022-09-30
     */
    getCertificates() {
        const url = '/v3/certificates';
        const headers = {
            Authorization: this.getAuthorization('GET', url),
        };
        return utils_1.request.get(url, {}, headers);
    }
}
module.exports = WxPayV3;
