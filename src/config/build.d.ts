declare const __ROOT_PLACE_NAME__: string;
declare const __TELEMETRY__: import("./types").TelemetryConfig;
declare const __CONNECTION__: import("./types").Connection;

declare module "@optical-view" {
  const View: import("react").ComponentType<import("../components/Telemetry/Tile").OpticalProps>;
  export const SpectrumPlot: typeof import("../components/Telemetry/SpectrumPlot").SpectrumPlot;
  export default View;
}
declare module "@selected-brand" {
  const brand: import("./types").Brand;
  export default brand;
}
declare module "@selected-variant" {
  const capabilities: import("./types").Capabilities;
  export default capabilities;
}
