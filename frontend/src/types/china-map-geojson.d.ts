// Import the national map directly: the CommonJS package entry also loads all
// province/city datasets, which none of our maps use.
declare module "china-map-geojson/lib/china.js" {
  const ChinaData: {
    type: "FeatureCollection";
    features: Array<Record<string, unknown>>;
  };

  export default ChinaData;
}
