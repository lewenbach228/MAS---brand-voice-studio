export type CloudStatus = {
  readonly configured: boolean;
  readonly connected: boolean;
  readonly label: string;
};

export async function readCloudStatus(): Promise<CloudStatus> {
  try {
    const response = await fetch("http://localhost:3000/health");

    if (!response.ok) {
      throw new Error("Healthcheck failed");
    }

    return {
      configured: true,
      connected: true,
      label: "API locale connectee"
    };
  } catch {
    return {
      configured: true,
      connected: false,
      label: "API locale indisponible"
    };
  }
}
