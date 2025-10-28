// src/utils/request.js

// 定义基础 URL
let BASE_URL = ""

// #ifdef H5
// H5 使用相对路径（会被 manifest.json 的 proxy 代理）
BASE_URL = "/api"
// #endif

// #ifndef H5
// App、微信小程序、支付宝小程序等必须用完整 HTTPS URL
BASE_URL = "http://192.168.31.108:8000/api" //  替换成你的线上后端地址！
// #endif

export { BASE_URL }
