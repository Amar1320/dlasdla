(function () {
  if (window.__3arbHostWebMcp) {
    return;
  }

  const endpoint = '/mcp';

  async function request(method, params) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method,
          params: params || {}
        })
      });

      if (!response.ok) {
        return {
          error: {
            status: response.status,
            message: response.statusText
          }
        };
      }

      return await response.json();
    } catch (error) {
      return {
        error: {
          message: error instanceof Error ? error.message : 'Request failed'
        }
      };
    }
  }

  const api = {
    endpoint,
    request,
    initialize: () => request('initialize', {}),
    listTools: () => request('tools/list', {}),
    callTool: (name, arguments_) => request('tools/call', { name, arguments: arguments_ || {} }),
    searchPublicPages: (query) => request('tools/call', { name: 'search_public_pages', arguments: { query } }),
    navigatePublicPage: (path) => request('tools/call', { name: 'navigate_public_page', arguments: { path } }),
    getCurrentPage: () => request('tools/call', { name: 'get_current_page', arguments: {} })
  };

  window.__3arbHostWebMcp = api;
  window.__webmcp = api;
})();