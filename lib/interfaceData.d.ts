export interface IConfig {
    appId: string;
    h5AppId?: string;
    wmpAppId?: string;
    appAppId?: string;
    mchId: string;
    apiKeyV3: string;
    serialNo: string;
    privateKey: string;
    /**
     * 微信支付平台证书公钥（或微信支付公钥），用于回调验签与敏感信息加密。
     * 注意：不是商户自己的 API 证书公钥。
     */
    publicKey: string;
    /**
     * 微信支付平台证书公钥（可选，优先级高于 publicKey，语义更明确）
     */
    platformPublicKey?: string;
    /**
     * 微信支付平台证书序列号（或微信支付公钥ID），用于敏感信息加密时的 Wechatpay-Serial 请求头
     */
    platformCertSerialNo?: string;
    payNotifyUrl: string;
    refundNotifyUrl: string;
}
export interface IResponse<T = any> {
    status: number;
    headers: Record<string, any>;
    data: T;
}
export interface IKey {
    [key: string]: string;
}
export interface IRefundWay {
    transaction_id?: string;
    out_trade_no?: string;
}
export interface ITransferDetailItem {
    out_detail_no: string;
    transfer_amount: number;
    transfer_remark: string;
    openid: string;
    user_name?: string;
}
export interface IAppPayParams {
    appid: string;
    partnerid: string;
    prepayid: string;
    package: string;
    noncestr: string;
    timestamp: string;
    sign: string;
}
export interface INotifyHeaders {
    [key: string]: string | string[] | undefined;
}
export interface INotifyResult<T = Record<string, any> | string> {
    event: Record<string, any>;
    data: T;
}
export interface ITransferSceneReportInfo {
    info_type: string;
    info_content: string;
}
export interface ITransferBillParams {
    appid?: string;
    out_bill_no: string;
    transfer_scene_id: string;
    openid: string;
    user_name?: string;
    transfer_amount: number;
    transfer_remark: string;
    notify_url?: string;
    user_recv_perception?: string;
    transfer_scene_report_infos?: ITransferSceneReportInfo[];
    [key: string]: any;
}
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'get' | 'post' | 'put' | 'delete';
