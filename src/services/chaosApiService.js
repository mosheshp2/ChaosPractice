const request = require("request");
const { createRequestOptions } = require("../utils/requestOptionsUtil");
const { extractValidIP } = require("../utils/ipValidationUtil");

class ChaosApiService {
  constructor(baseUrl = null, apiKey = null) {
    this.baseUrl =
      baseUrl || process.env.CHAOS_BASE_URL || "http://localhost:8000";
    this.apiKey = apiKey || process.env.CHAOS_API_KEY;
    this.token = null;
    this.tokenExpiry = null;
  }

  async getToken() {
    return new Promise((resolve, reject) => {
      if (!this.apiKey) {
        return reject(
          new Error(
            "API key is required. Set CHAOS_API_KEY environment variable."
          )
        );
      }

      if (this.token && this.tokenExpiry && Date.now() < this.tokenExpiry) {
        return resolve(this.token);
      }

      const createTokenOpts = createRequestOptions.tokenCreate(
        this.baseUrl,
        this.apiKey
      );

      request(createTokenOpts, (err, response, body) => {
        if (err) {
          return reject(new Error(`Token creation failed: ${err.message}`));
        }

        if (response.statusCode !== 201) {
          return reject(
            new Error(
              `Token creation failed with status ${
                response.statusCode
              }: ${JSON.stringify(body)}`
            )
          );
        }

        this.token = body;

        this.tokenExpiry = Date.now() + 15 * 60 * 1000;

        resolve(this.token);
      });
    });
  }

  async getVulnerabilities(page = 1, size = 10, retryCount = 0) {
    const maxRetries = 3;

    try {
      const token = await this.getToken();

      return new Promise((resolve, reject) => {
        const getValunsOpts = createRequestOptions.vulnerabilities(
          this.baseUrl,
          token,
          page,
          size
        );

        request(getValunsOpts, async (err, response, body) => {
          if (err) {
            return reject(
              new Error(`Get vulnerabilities failed: ${err.message}`)
            );
          }

          if (response.statusCode === 401 && retryCount < maxRetries) {
            console.log(
              `Token expired. Refreshing token and retrying... (attempt ${
                retryCount + 1
              }/${maxRetries})`
            );
            this.token = null;
            this.tokenExpiry = null;

            await new Promise((resolve) => setTimeout(resolve, 1000));

            try {
              const result = await this.getVulnerabilities(
                page,
                size,
                retryCount + 1
              );
              resolve(result);
            } catch (retryError) {
              reject(retryError);
            }
            return;
          }

          if (response.statusCode === 429 && retryCount < maxRetries) {
            const waitTime = Math.pow(2, retryCount) * 2000;
            console.log(
              `Rate limited. Retrying in ${waitTime}ms... (attempt ${
                retryCount + 1
              }/${maxRetries})`
            );

            await new Promise((resolve) => setTimeout(resolve, waitTime));

            try {
              const result = await this.getVulnerabilities(
                page,
                size,
                retryCount + 1
              );
              resolve(result);
            } catch (retryError) {
              reject(retryError);
            }
            return;
          }

          if (response.statusCode !== 200) {
            return reject(
              new Error(
                `Get vulnerabilities failed with status ${
                  response.statusCode
                }: ${JSON.stringify(body)}`
              )
            );
          }

          resolve(body);
        });
      });
    } catch (error) {
      throw error;
    }
  }

  async getEndpoints(retryCount = 0) {
    const maxRetries = 3;

    try {
      const token = await this.getToken();

      return new Promise((resolve, reject) => {
        const options = createRequestOptions.endpoints(this.baseUrl, token);

        request(options, async (err, response, body) => {
          if (err) {
            return reject(new Error(`Get endpoints failed: ${err.message}`));
          }

          if (response.statusCode === 401 && retryCount < maxRetries) {
            console.log(
              `Token expired on endpoints. Refreshing token and retrying... (attempt ${
                retryCount + 1
              }/${maxRetries})`
            );
            this.token = null;
            this.tokenExpiry = null;

            await new Promise((resolve) => setTimeout(resolve, 1000));
            try {
              const result = await this.getEndpoints(retryCount + 1);
              resolve(result);
            } catch (retryError) {
              reject(retryError);
            }
            return;
          }

          if (response.statusCode === 429 && retryCount < maxRetries) {
            const waitTime = Math.pow(2, retryCount) * 2000;
            console.log(
              `Rate limited on endpoints. Retrying in ${waitTime}ms... (attempt ${
                retryCount + 1
              }/${maxRetries})`
            );

            await new Promise((resolve) => setTimeout(resolve, waitTime));

            try {
              const result = await this.getEndpoints(retryCount + 1);
              resolve(result);
            } catch (retryError) {
              reject(retryError);
            }
            return;
          }

          if (response.statusCode !== 200) {
            return reject(
              new Error(
                `Get endpoints failed with status ${
                  response.statusCode
                }: ${JSON.stringify(body)}`
              )
            );
          }

          resolve(body);
        });
      });
    } catch (error) {
      throw error;
    }
  }

  async getAllVulnerabilities(size = 10) {
    try {
      console.log("Fetching all vulnerabilities from all pages...");
      let allVulnerabilities = [];
      let currentPage = 1;
      let hasMoreData = true;

      while (hasMoreData) {
        console.log(`Fetching page ${currentPage}...`);
        const pageData = await this.getVulnerabilities(currentPage, size);

        if (pageData && pageData.length > 0) {
          allVulnerabilities.push(...pageData);
          currentPage++;
          console.log(
            `Page ${currentPage - 1}: Found ${
              pageData.length
            } vulnerabilities. Total so far: ${allVulnerabilities.length}`
          );

          if (pageData.length < size) {
            hasMoreData = false;
          }
        } else {
          hasMoreData = false;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      console.log(
        `Completed! Total vulnerabilities fetched: ${allVulnerabilities.length}`
      );
      return allVulnerabilities;
    } catch (error) {
      throw error;
    }
  }

  async getAllIPsWithVulnerabilities() {
    try {
      console.log("Fetching all IPs with their vulnerabilities...");

      const [endpoints, allVulnerabilities] = await Promise.all([
        this.getEndpoints(),
        this.getAllVulnerabilities(),
      ]);

      console.log(
        `Found ${endpoints.length} endpoints and ${allVulnerabilities.length} vulnerabilities`
      );

      const ipVulnerabilityMap = endpoints.map((endpoint) => {
        const validIP = extractValidIP(endpoint.ip);

        if (!validIP) {
          console.log(
            `Skipping endpoint ${endpoint.endpoint_id} - invalid IP:`,
            endpoint.ip
          );
          return null;
        }

        const vulnerabilitiesForEndpoint = allVulnerabilities
          .filter((vuln) => vuln.endpoint_id === endpoint.endpoint_id)
          .map((vuln) => vuln.CVE);

        return {
          ip: validIP,
          vulnerabilities: vulnerabilitiesForEndpoint.filter(Boolean),
        };
      });

      console.log(
        `Processed ${ipVulnerabilityMap.length} IP addresses with vulnerabilities`
      );
      return ipVulnerabilityMap;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ChaosApiService;
