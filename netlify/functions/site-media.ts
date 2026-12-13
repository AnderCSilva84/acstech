import type { Config } from '@netlify/functions';
import { handleSiteRequest } from './_shared/site-content-service';
export default handleSiteRequest;
export const config:Config={path:'/api/site-media/:id'};
