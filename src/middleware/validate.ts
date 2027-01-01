import type { Request, RequestHandler } from "express";
import { ZodError, type ZodType } from "zod";

type RequestParams = Request["params"];
type RequestQuery = Request["query"];

type ValidationSource = "body" | "params" | "query";

export interface ValidationSchemas<
  TBody = unknown,
  TParams extends RequestParams = RequestParams,
  TQuery extends RequestQuery = RequestQuery,
> {
  body?: ZodType<TBody>;
  params?: ZodType<TParams>;
  query?: ZodType<TQuery>;
}

export function validate<
  TBody = unknown,
  TParams extends RequestParams = RequestParams,
  TQuery extends RequestQuery = RequestQuery,
>(schemas: ValidationSchemas<TBody, TParams, TQuery>): RequestHandler {
  return (req, _res, next) => {
    const issues: ZodError["issues"] = [];
    let body: TBody | undefined;
    let params: TParams | undefined;
    let query: TQuery | undefined;

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (result.success) body = result.data;
      else issues.push(...prefixIssues(result.error, "body"));
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (result.success) params = result.data;
      else issues.push(...prefixIssues(result.error, "params"));
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (result.success) query = result.data;
      else issues.push(...prefixIssues(result.error, "query"));
    }

    if (issues.length > 0) {
      next(new ZodError(issues));
      return;
    }

    if (body !== undefined) req.body = body;
    if (params !== undefined) req.params = params;
    if (query !== undefined) req.query = query;
    next();
  };
}

function prefixIssues(error: ZodError, source: ValidationSource): ZodError["issues"] {
  return error.issues.map((issue) => ({ ...issue, path: [source, ...issue.path] }));
}
