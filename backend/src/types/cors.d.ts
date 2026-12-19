declare module 'cors' {
  import type { RequestHandler } from 'express';
  interface CorsOptions {
    origin?: boolean | string | RegExp | Array<string | RegExp>;
    methods?: string | string[];
    allowedHeaders?: string | string[];
    credentials?: boolean;
  }
  function cors(options?: CorsOptions): RequestHandler;
  export = cors;
}
