declare const _default: {
    http: import("axios").AxiosInstance;
    get: (url: string, data?: any, headers?: any) => Promise<any>;
    post: (url: string, data?: any, headers?: any) => Promise<any>;
    destroy: (url: string, data?: any, headers?: any) => Promise<any>;
    put: (url: string, data?: any, headers?: any) => Promise<any>;
};
export default _default;
