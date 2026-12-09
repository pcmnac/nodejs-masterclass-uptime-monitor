/**
 * Request handlers. Each one gets `{ trimmedPath, query, method, headers, payload }` and returns
 * `{ statusCode, payload }`.
 */
const handlers = {};

// ping handler: lets a monitor check that the service is up
handlers.ping = async ({ method }) => {
  if (method !== 'get' && method !== 'head') {
    return {
      statusCode: 405,
      payload: { error: 'Method not allowed' },
      headers: { Allow: 'GET, HEAD' },
    };
  }
  return { statusCode: 200, payload: {} };
};

handlers.notFound = async () => ({ statusCode: 404, payload: {} });

// define a request router (a Map, so paths like "constructor" or "__proto__" can never match)
const router = new Map([['ping', handlers.ping]]);

module.exports = { handlers, router };
