// Define the `main` function

const proxyName = "Mode";

function main(params) {
  if (!params.proxies) return params;
  overwriteRules(params);
  overwriteProxyGroups(params);
  overwriteDns(params);
  return params;
}
// 覆写规则
function overwriteRules(params) {
  const customRules = [
    // 在此添加自定义规则，最高优先级。
    // 为了方便区分，可设置 全局代理模式 或 自定义代理组。
    // 示例 1 ：使用 全局代理模式
    //"DOMAIN-SUFFIX,linux.do," + proxyName,
    // 示例 2 ：使用 自定义代理组 1
    //"DOMAIN-SUFFIX,gstatic.com, 自定义代理组 1",
    // 示例 3 ：使用 自定义代理组 2
    //"DOMAIN-SUFFIX,googleapis.com, 自定义代理组 2",
  ];
}
// 覆写代理组
function overwriteProxyGroups(params) {
  // 所有代理
  const allProxies = params["proxies"].map((e) => e.name);
  // 自动选择代理组，按地区分组选延迟最低
  const autoProxyGroupRegexs = [
    { name: "HK - 自动选择", regex: / 香港 | HK|Hong|🇭🇰/ },
    { name: "US - 自动选择", regex: / 美国 | US|United States|America|🇺🇸/ },
    { name: "JP - 自动选择", regex: / 日本 | JP|Japan|🇯🇵/ },
    { name: "SG - 自动选择", regex: / 新加坡 | 狮城 | SG|Singapore|🇸🇬/ },
    { name: "RU - 自动选择", regex: / 俄罗斯 | RU|Russia|🇷🇺/ },
    { name: "TW - 自动选择", regex: / 台湾 | TW|Taiwan|Wan|🇨🇳|🇹🇼/ },
    { name: "其它 - 自动选择", regex: /(?!.*(?: 剩余 | 到期 | 主页 | 官网 | 游戏 | 关注))(.*)/ },
  ];

  const autoProxyGroups = autoProxyGroupRegexs
    .map((item) => ({
      name: item.name,
      type: "url-test",
      url: "http://www.gstatic.com/generate_204",
      interval: 300,
      tolerance: 50,
      proxies: getProxiesByRegex(params, item.regex),
    }))
    .filter((item) => item.proxies.length > 0);

  const groups = [
    {
      name: proxyName,
      type: "select",
      url: "http://www.gstatic.com/generate_204",
      proxies: [
        "Select",
        "AutoSelect",
        "Mira",
        ...autoProxyGroups.map((g) => g.name),
        "DIRECT",
      ],
    },
    {
      name: "Select",
      type: "select",
      proxies: allProxies,
    },
    {
      name: "Mira",
      type: "select",
      proxies: [
        "Mira-proxy"
      ],
    },
    {
      name: "AutoSelect",
      type: "url-test",
      url: "http://www.gstatic.com/generate_204",
      interval: 300,
      tolerance: 50,
      proxies: allProxies,
    },
    ...autoProxyGroups
  ];
  params["proxy-groups"] = groups;

}
// 防止 dns 泄露
function overwriteDns(params) {
  const cnDnsList = [
    "https://223.5.5.5/dns-query",
    "https://1.12.12.12/dns-query",
  ];
  const trustDnsList = [
    'quic://dns.cooluc.com',
    "https://1.0.0.1/dns-query",
    "https://1.1.1.1/dns-query",
  ];

  const dnsOptions = {
    enable: true,
    "prefer-h3": true, // 如果 DNS 服务器支持 DoH3 会优先使用 h3
    "default-nameserver": cnDnsList, // 用于解析其他 DNS 服务器、和节点的域名，必须为 IP, 可为加密 DNS。注意这个只用来解析节点和其他的 dns，其他网络请求不归他管
    nameserver: trustDnsList, // 其他网络请求都归他管

    // 这个用于覆盖上面的 nameserver
    "nameserver-policy": {
      //[combinedUrls]: notionDns,
      "geosite:cn": cnDnsList,
      "geosite:geolocation-!cn": trustDnsList,
      // 如果你有一些内网使用的 DNS，应该定义在这里，多个域名用英文逗号分割
      // '+. 公司域名.com, www.4399.com, +.baidu.com': '10.0.0.1'
    },
    fallback: trustDnsList,
    "fallback-filter": {
      geoip: true,
      // 除了 geoip-code 配置的国家 IP, 其他的 IP 结果会被视为污染 geoip-code 配置的国家的结果会直接采用，否则将采用 fallback 结果
      "geoip-code": "CN",
      //geosite 列表的内容被视为已污染，匹配到 geosite 的域名，将只使用 fallback 解析，不去使用 nameserver
      geosite: ["gfw"],
      ipcidr: ["240.0.0.0/4"],
      domain: ["+.google.com", "+.facebook.com", "+.youtube.com"],
    },
  };

  // GitHub 加速前缀
  const githubPrefix = "https://fastgh.lainbo.com/";

  // GEO 数据 GitHub 资源原始下载地址
  const rawGeoxURLs = {
    geoip:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip-lite.dat",
    geosite:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat",
    mmdb: "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/country-lite.mmdb",
  };

  // 生成带有加速前缀的 GEO 数据资源对象
  const accelURLs = Object.fromEntries(
    Object.entries(rawGeoxURLs).map(([key, githubUrl]) => [
      key,
      `${githubPrefix}${githubUrl}`,
    ])
  );

  const otherOptions = {
    "unified-delay": true,
    "tcp-concurrent": true,
    profile: {
      "store-selected": true,
      "store-fake-ip": true,
    },
    sniffer: {
      enable: true,
      sniff: {
        TLS: {
          ports: [443, 8443],
        },
        HTTP: {
          ports: [80, "8080-8880"],
          "override-destination": true,
        },
      },
    },
    "geodata-mode": true,
    "geox-url": accelURLs,
  };

  params.dns = { ...params.dns, ...dnsOptions };
  Object.keys(otherOptions).forEach((key) => {
    params[key] = otherOptions[key];
  });
}

function getProxiesByRegex(params, regex) {
  const matchedProxies = params.proxies.filter((e) => regex.test(e.name)).map((e) => e.name);
  return matchedProxies.length > 0 ? matchedProxies : ["手动选择"];
}

function getManualProxiesByRegex(params, regex) {
  const matchedProxies = params.proxies.filter((e) => regex.test(e.name)).map((e) => e.name);
  return matchedProxies.length > 0 ? matchedProxies : ["DIRECT", "手动选择", proxyName];
}