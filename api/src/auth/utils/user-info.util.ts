import { UAParser } from 'ua-parser-js';
import type { Request } from 'express';

export function getUserInfo(req: Request) {
  const ip =
    (req.headers['x-forwarded-for'] as any) || req.socket.remoteAddress;
  const parser = new UAParser(req.headers['user-agent'] as string | undefined);
  const ua = parser.getResult();

  return {
    ip: Array.isArray(ip) ? ip[0] : ip,
    browser: ua.browser.name,
    os: ua.os.name,
    device: ua.device.type || 'Desktop',
    location: Array.isArray(ip) ? ip[0] : ip, // For now, using IP as location identifier
  };
}
