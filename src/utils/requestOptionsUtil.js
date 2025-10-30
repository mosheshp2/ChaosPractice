const createRequestOptions = {
  tokenCreate: (baseUrl, apiKey, timeout = 10000) => ({
    url: `${baseUrl}/api/token/create`,
    method: "POST",
    json: true,
    body: { apiKey },
    timeout,
  }),

  vulnerabilities: (baseUrl, token, page, size, timeout = 15000) => ({
    url: `${baseUrl}/api/vulnerabilities`,
    method: "GET",
    json: true,
    headers: {
      authorization: `Bearer ${token}`,
    },
    qs: { page, size },
    timeout,
  }),

  endpoints: (baseUrl, token, timeout = 15000) => ({
    url: `${baseUrl}/api/endpoints`,
    method: "GET",
    json: true,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    timeout,
  }),
};

module.exports = { createRequestOptions };
