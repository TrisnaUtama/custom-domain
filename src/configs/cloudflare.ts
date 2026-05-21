export const cloudflareConfig = {
  apiToken: process.env.CLOUDFLARE_API_TOKEN!,
  zoneId: process.env.CLOUDFLARE_ZONE_ID!,
  baseDomain: process.env.BASE_DOMAIN!,
  tunnelCname: process.env.TUNNEL_CNAME_TARGET!,
  assessmentDomain: process.env.ASSESSMENT_DOMAIN!,
};
