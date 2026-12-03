import { HttpMethod, IAppPayParams, IConfig, IKey, INotifyHeaders, INotifyResult, IRefundWay, IResponse, ITransferBillParams, ITransferDetailItem } from './interfaceData';
/**
 * [官方文档](https://pay.weixin.qq.com/wiki/doc/apiv3/index.shtml)
 */
declare class WxPayV3 {
    constructor(config: IConfig);
    config: IConfig;
    /**
     * @desc 生成签名
     * @param data {object} 需要加密的参数
     * @return string
     * @author chenbz
     * @date 2022-09-28
     */
    createSignature(data: IKey): string;
    /**
     * @desc 获取请求头token
     * @param method {string} 请求类型
     * @param url {string} 请求路径
     * @param body {object} 请求参数
     * @return promise
     * @author chenbz
     * @date 2022-09-28
     */
    getAuthorization(method: string | undefined, url: string, body?: string | object): string;
    /**
     * @desc 通用已签名请求入口（用于调用 SDK 尚未封装的任意微信支付 V3 接口）
     * @param method {HttpMethod} 请求方法（GET / POST / PUT / DELETE）
     * @param url {string} 微信支付 V3 接口路径（以 /v3/ 开头，GET 参数直接拼在 url 中）
     * @param data {object | string} 可选，请求体参数（POST / PUT / DELETE 时传入）
     * @param extraHeaders {Record<string, string>} 可选，附加请求头（如 Wechatpay-Serial）
     * @return Promise<IResponse<T>>
     */
    request<T = any>(method: HttpMethod, url: string, data?: object | string, extraHeaders?: Record<string, string>): Promise<IResponse<T>>;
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
    verifySignature(signature: string, timestamp: string, nonce: string, data: string | object, platformPublicKey?: string): boolean;
    /**
     * @desc 使用微信支付平台证书公钥加密敏感信息（RSAES-OAEP with SHA-1）
     * @param plaintext {string} 明文字符串
     * @param platformPublicKey {string} 可选，微信支付平台证书公钥，不传则取 config.platformPublicKey || config.publicKey
     * @return string Base64 密文
     */
    encryptSensitiveData(plaintext: string, platformPublicKey?: string): string;
    /**
     * @desc 解密AES
     * @param cipherText {string} 密文（Base64）
     * @param add {string} associated_data字符串
     * @param iv {string} nonce字符串
     * @return Record<string, any> | string
     * @author chenbz
     * @date 2022-09-28
     */
    decryptAES(cipherText: string, add: string, iv: string): Record<string, any> | string;
    /**
     * @desc 一站式解析微信支付/退款/转账回调（自动验签 + AES-256-GCM 解密）
     * @param headers {INotifyHeaders} HTTP 回调请求头（兼容大小写键名）
     * @param rawBody {string | object} 回调原始请求体字符串（强烈推荐传 rawBody，兼容 object）
     * @param platformPublicKey {string} 可选，微信支付平台证书公钥或微信支付公钥
     * @return INotifyResult<T> 包含外层事件 event 与解密后的业务数据 data
     */
    parseNotify<T = Record<string, any> | string>(headers: INotifyHeaders, rawBody: string | object, platformPublicKey?: string): INotifyResult<T>;
    /**
     * @desc 生成订单号(使用uuid确保唯一性)
     * @return string
     * @author chenbz
     * @date 2022-09-28
     */
    createOrderNo(): string;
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
    jsApi(outTradeNo: string, payerOpenId: string, amountTotal: number, description: string, options?: any): Promise<any>;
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
    jsApiPay(outTradeNo: string, payerOpenId: string, amountTotal: number, description: string, options?: any): Promise<{
        appId: string;
        timeStamp: string;
        nonceStr: string;
        package: string;
        signType: string;
        paySign: string;
    }>;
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
    wmpPay(outTradeNo: string, payerOpenId: string, amountTotal: number, description: string, options?: any): Promise<{
        appId: string;
        timeStamp: string;
        nonceStr: string;
        package: string;
        signType: string;
        paySign: string;
    }>;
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
    h5Pay(outTradeNo: string, amountTotal: number, description: string, payerClientIp?: string, options?: any): Promise<IResponse<{
        h5_url: string;
    }>>;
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
    nativePay(outTradeNo: string, amountTotal: number, description: string, options?: any): Promise<IResponse<{
        code_url: string;
    }>>;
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
    appPay(outTradeNo: string, amountTotal: number, description: string, options?: any): Promise<IResponse<{
        prepay_id: string;
    }>>;
    /**
     * @desc 生成 App 端调起微信支付所需的完整签名参数
     * @param prepayId {string} 预支付交易会话ID（由 appPay 接口返回）
     * @return IAppPayParams
     */
    getAppPayParams(prepayId: string): IAppPayParams;
    /**
     * @desc App 下单并直接返回客户端调起微信支付的签名参数
     * @param outTradeNo {string} 商户订单号 => 可调用"createOrderNo()"方法生成
     * @param amountTotal {number} 订单总金额(单位:分)
     * @param description {string} 商品描述
     * @param options {any} 选项 => 可覆盖已有参数
     * @return Promise<IAppPayParams>
     */
    appPaySign(outTradeNo: string, amountTotal: number, description: string, options?: any): Promise<IAppPayParams>;
    /**
     * @desc 根据微信支付订单号查询
     * @param transactionId {string} 微信支付订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getOrderByTransactionId(transactionId: string): Promise<any>;
    /**
     * @desc 根据商户订单号查询
     * @param outTradeNo {string} 商户订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getOrderByOutTradeNo(outTradeNo: string): Promise<any>;
    /**
     * @desc 关闭订单
     * @param outTradeNo {string} 商户订单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    closeOrderByOutTradeNo(outTradeNo: string): Promise<any>;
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
    refundDomestic(refundWay: IRefundWay, outRefundNo: string, amountTotal: number, amountRefund: number, options?: any): Promise<any>;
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
    refundDomesticByTransactionId(transactionId: string, outRefundNo: string, amountTotal: number, amountRefund: number, options?: any): Promise<any>;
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
    refundDomesticByOutTradeNo(outTradeNo: string, outRefundNo: string, amountTotal: number, amountRefund: number, options?: any): Promise<any>;
    /**
     * @desc 查询单笔退款
     * @param outRefundNo {string} 商户退款单号
     * @return object
     * @author chenbz
     * @date 2022-09-28
     */
    getRefundDomesticByOutRefundNo(outRefundNo: string): Promise<any>;
    /**
     * @desc 获取申请交易账单
     * @param billDate {string} 账单日期
     * @param billType {string} 账单类型 => [ALL：返回当日所有订单信息（不含充值退款订单）] [SUCCESS：返回当日成功支付的订单（不含充值退款订单）] [REFUND：返回当日退款订单（不含充值退款订单）]
     * @param tarType {string} 压缩类型
     * @return object
     * @author chenbz
     * @date 2022-09-29
     */
    getTradeBill(billDate: string, billType?: string, tarType?: string): Promise<any>;
    /**
     * @desc 获取申请资金账单
     * @param billDate {string} 账单日期
     * @param accountType {string} 资金账户类型 => [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
     * @param tarType {string} 压缩类型
     * @return object
     * @author chenbz
     * @date 2022-09-29
     */
    getFundFlowBill(billDate: string, accountType?: string, tarType?: string): Promise<any>;
    /**
     * @desc 下载申请交易账单
     * @param billDate {string} 账单日期
     * @param billType {string} 账单类型
     * @param tarType {string} 压缩类型
     * @return 账单文件的数据流
     * @author chenbz
     * @date 2022-09-29
     */
    downloadTradeBill(billDate: string, billType?: string, tarType?: string): Promise<any>;
    /**
     * @desc 下载申请资金账单
     * @param billDate {string} 账单日期
     * @param accountType {string} 资金账户类型 => [BASIC：基本账户] [OPERATION：运营账户] [FEES：手续费账户]
     * @param tarType {string} 压缩类型
     * @return 账单文件的数据流
     * @author chenbz
     * @date 2022-09-29
     */
    downloadFundFlowBill(billDate: string, accountType?: string, tarType?: string): Promise<any>;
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
    transferBatches(outBatchNo: string, batchName: string, batchRemark: string, transferDetailList: ITransferDetailItem[], options?: any): Promise<any>;
    /**
     * @desc 发起新版商家转账（用户确认收款模式）
     * @param params {ITransferBillParams} 转账参数（user_name 传明文即可，SDK 自动加密并附带 Wechatpay-Serial 头）
     * @return Promise<IResponse<any>>
     */
    createTransferBill(params: ITransferBillParams): Promise<IResponse<any>>;
    /**
     * @desc 根据商户单号查询新版商家转账单
     * @param outBillNo {string} 商户单号
     * @return Promise<IResponse<any>>
     */
    getTransferBillByOutBillNo(outBillNo: string): Promise<IResponse<any>>;
    /**
     * @desc 根据微信转账单号查询新版商家转账单
     * @param transferBillNo {string} 微信转账单号
     * @return Promise<IResponse<any>>
     */
    getTransferBillByNo(transferBillNo: string): Promise<IResponse<any>>;
    /**
     * @desc 撤销新版商家转账单（用户确认收款前可撤销）
     * @param outBillNo {string} 商户单号
     * @return Promise<IResponse<any>>
     */
    cancelTransferBill(outBillNo: string): Promise<IResponse<any>>;
    /**
     * @desc 获取平台证书列表
     * @return object
     * @author chenbz
     * @date 2022-09-30
     */
    getCertificates(): Promise<any>;
}
export = WxPayV3;
