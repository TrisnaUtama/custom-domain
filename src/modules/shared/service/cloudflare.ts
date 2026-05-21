import axios from "axios";

export async function createCloudflareDNS(name: string) {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID;

  await axios.post(
    `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`,
    {
      type: "A",
      name,
      content: process.env.APP_IP,
      proxied: true,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
    },
  );
}
