export type Unit = "ea" | "ft" | "rolls" | "slabs";
export type Location = "tx" | "oh" | "";

export interface StockItem {
  sku: string;
  skus: string[];
  description: string;
  material: string;
  thickness: string;
  width: string;
  durometer: string;
  unit: Unit;
  texas: number;
  texasOnOrder: number;
  ohio: number;
  ohioOnOrder: number;
}
