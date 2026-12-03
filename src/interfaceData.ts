export interface IConfig {
  appId: string;  // 应用ID
  h5AppId?: string; // h5AppId
  wmpAppId?: string; // wmpAppId
  appAppId?: string; // appAppId
  mchId: string; // 商户ID
  apiKeyV3: string; // API_v3密钥
  serialNo: string; // 商户API证书序列号
  privateKey: string; // 商户API证书私钥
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
  payNotifyUrl: string; // 支付回调地址
  refundNotifyUrl: string; // 退款回调地址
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
  transaction_id?: string;  // 微信订单号
  out_trade_no?: string;  // 商户内部订单号
}

export interface ITransferDetailItem {
  out_detail_no: string;  // 商家明细单号 => 可调用"createOrderNo()"方法生成
  transfer_amount: number;  // 转账金额(单位:分)
  transfer_remark: string;  // 转账备注
  openid: string;  // openid是微信用户在公众号appid下的唯一用户标识
  user_name?: string;  // 收款用户姓名, 明细转账金额 >= 2,000元，收款用户姓名必填
}

export interface IAppPayParams {
  appid: string; // 应用ID
  partnerid: string; // 商户号
  prepayid: string; // 预支付交易会话ID
  package: string; // 固定值 "Sign=WXPay"
  noncestr: string; // 随机字符串
  timestamp: string; // 时间戳(秒)
  sign: string; // 签名
}

export interface INotifyHeaders {
  [key: string]: string | string[] | undefined;
}

export interface INotifyResult<T = Record<string, any> | string> {
  event: Record<string, any>; // 回调原始事件对象（含 id、create_time、event_type、summary 等）
  data: T; // AES-256-GCM 解密后的业务数据
}

export interface ITransferSceneReportInfo {
  info_type: string; // 信息类型，如 "岗位类型"、"报酬说明"
  info_content: string; // 信息内容
}

export interface ITransferBillParams {
  appid?: string; // 商户AppID，默认取 config.appId
  out_bill_no: string; // 商户单号 => 可调用"createOrderNo()"方法生成
  transfer_scene_id: string; // 转账场景ID，如 "1000"（现金营销）、"1005"（佣金报酬）等
  openid: string; // 收款用户OpenID
  user_name?: string; // 收款用户姓名（转账金额 >= 2,000元时必填，传明文即可，SDK自动加密）
  transfer_amount: number; // 转账金额(单位:分)
  transfer_remark: string; // 转账备注
  notify_url?: string; // 通知地址，默认取 config.payNotifyUrl
  user_recv_perception?: string; // 用户收款感知
  transfer_scene_report_infos?: ITransferSceneReportInfo[]; // 转账场景报备信息
  [key: string]: any; // 允许透传其他微信扩展字段
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'get' | 'post' | 'put' | 'delete';
