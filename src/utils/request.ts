import axios from 'axios';

interface IBaseRequest {
  url: string;
  method: string;
  data?: any;
  headers?: any;
}

const http = axios.create({
  baseURL: 'https://api.mch.weixin.qq.com',
  timeout: 6 * 1000, // 设置请求超时 6s
});

const baseRequest = ({ url, method, data, headers }: IBaseRequest): Promise<any> => {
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


const get = (url: string, data?: any, headers?: any) => {
  const method = 'get';

  return baseRequest({ url, method, data, headers });
}

const post = (url: string, data?: any, headers?: any) => {
  const method = 'post';

  return baseRequest({ url, method, data, headers });
}

const destroy = (url: string, data?: any, headers?: any) => {
  const method = 'delete';

  return baseRequest({ url, method, data, headers });
}

const put = (url: string, data?: any, headers?: any) => {
  const method = 'put';

  return baseRequest({ url, method, data, headers });
}


export default {
  http,
  get,
  post,
  destroy,
  put,
};
