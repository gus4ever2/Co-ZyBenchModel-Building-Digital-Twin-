import api, { guestApi } from "../../lib/api";

export type PlantSweepParameters = {
  reflectance: number;
  transmittance: number;
  vcmax: number;
  jmax: number;
  rd: number;
  stomatalG0: number;
  stomatalG1: number;
  leafWidthM: number;
  windSpeedMPerS: number;
  stomatalRatio: number;
  leafAbsorptance: number;
  gridPreset: "production";
};

export const DEFAULT_PLANT_SWEEP_PARAMETERS: PlantSweepParameters = {
  reflectance: 0.09,
  transmittance: 0.06,
  vcmax: 28.4,
  jmax: 51.1,
  rd: 0.42,
  stomatalG0: 0.0001,
  stomatalG1: 0.18,
  leafWidthM: 0.05,
  windSpeedMPerS: 0.2,
  stomatalRatio: 1.0,
  leafAbsorptance: 0.86,
  gridPreset: "production",
};

export type PlantCreationEvent = {
  id: string;
  name: string;
  city?: string;
  status: string;
  progress: number;
  error?: string;
  modelReady: boolean;
  profileGridPointCount: number;
  reflectance: number;
  transmittance: number;
  vcmax: number;
  jmax: number;
  rd: number;
  totalLeafAreaM2?: number | null;
};

export type PlantListResponse = {
  count: number;
  plants: PlantCreationEvent[];
};

export async function loadPlants() {
  const { data } = await api.get<PlantListResponse>("/v1/plants");
  return data.plants ?? [];
}

export async function cancelPlantGeneration(plantId: string) {
  await api.post(`/v1/plants/${plantId}/cancel`);
}

export async function deletePlant(plantId: string) {
  await api.delete(`/v1/plants/${plantId}`);
}

export async function createPlantDigitalTwin(
  plantName: string,
  parameters: PlantSweepParameters,
  objFile: File,
) {
  const body = new FormData();
  body.append("plantName", plantName);
  body.append("reflectance", String(parameters.reflectance));
  body.append("transmittance", String(parameters.transmittance));
  body.append("vcmax", String(parameters.vcmax));
  body.append("jmax", String(parameters.jmax));
  body.append("rd", String(parameters.rd));
  body.append("stomatalG0", String(parameters.stomatalG0));
  body.append("stomatalG1", String(parameters.stomatalG1));
  body.append("leafWidthM", String(parameters.leafWidthM));
  body.append("windSpeedMPerS", String(parameters.windSpeedMPerS));
  body.append("stomatalRatio", String(parameters.stomatalRatio));
  body.append("leafAbsorptance", String(parameters.leafAbsorptance));
  body.append("gridPreset", parameters.gridPreset);
  body.append("objFile", objFile);
  const { data } = await api.post<{ plantId: string }>("/v1/plants", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.plantId;
}

export async function loadPlant(plantId: string, guestMode = false) {
  const client = guestMode ? guestApi : api;
  const path = guestMode
    ? `/v1/guest/plants/${plantId}`
    : `/v1/plants/${plantId}`;
  const { data } = await client.get<PlantCreationEvent>(path);
  return data;
}

export async function downloadPlantJson(plantId: string) {
  const { data } = await api.get<Blob>(`/v1/plants/${plantId}/export`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `plant-${plantId}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function loadPlantModelFiles(plantId: string, guestMode = false) {
  const client = guestMode ? guestApi : api;
  const basePath = guestMode ? `/v1/guest/plants/${plantId}` : `/v1/plants/${plantId}`;
  const [obj, mtl] = await Promise.all([
    client.get<string>(`${basePath}/obj`, { responseType: "text" }),
    client.get<string>(`${basePath}/mtl`, { responseType: "text" }),
  ]);
  return { obj: obj.data, mtl: mtl.data };
}

export async function loadPlantLibrary() {
  const plants = await loadPlants();
  return plants.filter(
    (plant) => plant.status === "COMPLETED" && plant.modelReady,
  );
}
