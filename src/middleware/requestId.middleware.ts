import type { Request, Response, NextFunction } from "express";
import {  v4 } from "uuid";

const REQ_ID_HEADER = 'X-REQUEST-ID';

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const reqHeaders = req.headers;
    let reqId: string;
    if (REQ_ID_HEADER in reqHeaders) {
        reqId = reqHeaders[REQ_ID_HEADER] as string;
    } else {
        reqId = v4();
    }
    res.setHeader(REQ_ID_HEADER, reqId);
    next();
}