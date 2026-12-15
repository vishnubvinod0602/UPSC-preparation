export function adapt(handler) {
  return async (request, context) => {
    const event = {
      rawUrl: request.url,
      headers: Object.fromEntries(request.headers.entries()),
      httpMethod: request.method,
      body: request.method === "GET" || request.method === "HEAD" ? null : await request.text(),
      queryStringParameters: Object.fromEntries(new URL(request.url).searchParams.entries()),
      path: new URL(request.url).pathname,
      requestContext: { ...context }
    };
    const result = await handler(event, context);
    if (result instanceof Response || result === undefined) return result;
    if (!result || typeof result !== "object") throw new TypeError("Function must return a Response or undefined");
    const headers = new Headers(result.headers || {});
    for (const [name, values] of Object.entries(result.multiValueHeaders || {})) {
      for (const value of (Array.isArray(values) ? values : [values])) headers.append(name, value);
    }
    return new Response(result.body ?? null, { status: result.statusCode || 200, headers });
  };
}
