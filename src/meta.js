// ==UserScript==
// @name         DouyuPro
// @namespace    https://github.com/qianjiachun/douyuEx
// @version      1.2.0
// @description  斗鱼观看增强：清爽页面、画质播放、弹幕与高能雷达、监控墙小窗、背包与互动、游戏挂机、一键签到与快捷键。基于 DouyuEx（MIT）精简。
// @author       ZUOAJ
// @homepage     https://douyu.daosilin.com
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' fill='none'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='6' y1='4' x2='58' y2='62' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23173b46'/%3E%3Cstop offset='.55' stop-color='%230b1f27'/%3E%3Cstop offset='1' stop-color='%23061015'/%3E%3C/linearGradient%3E%3ClinearGradient id='b' x1='23' y1='16' x2='54' y2='33' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23ffe785'/%3E%3Cstop offset='.55' stop-color='%23ffb224'/%3E%3Cstop offset='1' stop-color='%23ff8a18'/%3E%3C/linearGradient%3E%3ClinearGradient id='c' x1='23' y1='32' x2='54' y2='48' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23ff9914'/%3E%3Cstop offset='1' stop-color='%23df4d12'/%3E%3C/linearGradient%3E%3ClinearGradient id='d' x1='11' y1='18' x2='23' y2='46' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23f7fcfa'/%3E%3Cstop offset='1' stop-color='%2384d2c4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='1' y='1' width='62' height='62' rx='15' fill='url(%23a)' stroke='%232f616b' stroke-width='1.5'/%3E%3Ccircle cx='51' cy='13' r='4.4' fill='%23ff5436' opacity='.24'/%3E%3Ccircle cx='51' cy='13' r='2.1' fill='%23ff5c3a'/%3E%3Cpath d='M11.6 19.6C10.9 18.4 12.1 17 13.4 17.7C17.8 20.1 21.1 24.7 22.8 30.6C23.1 31.5 23.1 32.5 22.8 33.4C21.1 39.3 17.8 43.9 13.4 46.3C12.1 47 10.9 45.6 11.6 44.4L16.7 34.7C17.6 33 17.6 31 16.7 29.3L11.6 19.6Z' fill='url(%23d)'/%3E%3Cpath d='M24.2 31.8H54.4C54.2 32.9 53.7 33.9 52.8 34.6C46.5 39.9 38.8 44.3 30.8 46.8C29.4 47.2 28.2 45.8 28.8 44.4L30.4 41C26.7 39.2 24.5 35.9 24.2 31.8Z' fill='url(%23c)'/%3E%3Cpath d='M24.2 32.2C24.7 24.3 29.1 18.4 35.8 15.6C37.1 15 38.4 16.4 37.8 17.7L36.8 20C43.1 21.8 48.6 25.4 53.1 29.8C54.3 31 54.6 31.7 54.4 32.2H24.2Z' fill='url(%23b)'/%3E%3Ccircle cx='42.6' cy='29.1' r='2.5' fill='%2307151b'/%3E%3Ccircle cx='43.5' cy='28.3' r='.9' fill='%23fffef7'/%3E%3C/svg%3E
// @match        *://*.douyu.com/*
// @match        *://*.douyucdn.cn/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      douyu.com
// @connect      douyucdn.cn
// @connect      yuba.douyu.com
// @connect      mapi-yuba.douyu.com
// @connect      apiv2.douyucdn.cn
// @connect      13.xiebin.best
// @connect      dianfanbao.cc
// ==/UserScript==
