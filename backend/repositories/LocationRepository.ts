import { db } from "../db/index.ts";
import { canton, distrito, provincia } from "../db/schema.ts";

export type Location = {
  name: string;
  cantons: { name: string; districts: string[] }[];
};

const byName = (a: string, b: string) => a.localeCompare(b, "es");

const LocationRepository = {
  findAll: async (): Promise<Location[]> => {
    const [provinces, cantons, districts] = await Promise.all([
      db.select().from(provincia),
      db.select().from(canton),
      db.select().from(distrito),
    ]);
    return provinces
      .map((province) => ({
        name: province.nombreProvincia,
        cantons: cantons
          .filter((c) => c.nombreProvincia === province.nombreProvincia)
          .map((c) => ({
            name: c.nombreCanton,
            districts: districts
              .filter((d) => d.nombreCanton === c.nombreCanton)
              .map((d) => d.nombreDistrito)
              .sort(byName),
          }))
          .sort((a, b) => byName(a.name, b.name)),
      }))
      .sort((a, b) => byName(a.name, b.name));
  },
};

export default LocationRepository;
