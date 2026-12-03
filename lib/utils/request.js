"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = require("axios");
const http = axios_1.default.create({
    baseURL: 'https://api.mch.weixin.qq.com',
    timeout: 6 * 1000, // 设置请求超时 6s
});
const baseRequest = ({ url, method, data, headers }) => {
    const isGet = method.toLowerCase() === 'get';
    return http({
        url,
        method,
        headers,
        data: isGet ? undefined : data,
        params: isGet ? data : undefined,
    })
        .then(response => {
        const { status, headers: resHeaders, data: resData } = response;
        return { status, headers: resHeaders, data: resData };
    })
        .catch((error) => {
        if (error && error.response) {
            const { status, headers: resHeaders, data: resData } = error.response;
            return Promise.reject({ status, headers: resHeaders, data: resData });
        }
        return Promise.reject(error);
    });
};
const get = (url, data, headers) => {
    const method = 'get';
    return baseRequest({ url, method, data, headers });
};
const post = (url, data, headers) => {
    const method = 'post';
    return baseRequest({ url, method, data, headers });
};
const destroy = (url, data, headers) => {
    const method = 'delete';
    return baseRequest({ url, method, data, headers });
};
const put = (url, data, headers) => {
    const method = 'put';
    return baseRequest({ url, method, data, headers });
};
exports.default = {
    http,
    get,
    post,
    destroy,
    put,
};
