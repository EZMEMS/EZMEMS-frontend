import { useId } from "react";
import { initialUnits, type Channel } from "../../utils/registry";
import type { Spectrum } from "../../utils/opticalPresentation";
import {
  colors,
  spectralBands,
  rangeLabel,
  bandPosition,
  spectrumBounds,
  spectrumNumber,
  snapshotBands,
  type Readings,
} from "../../utils/spectrum";
import { localLabel, yPercent } from "../../utils/singleChart";
import { useChartScale } from "../../utils/hooks/useChartScale";
import { scalePolicy } from "../../config/presentation";
import "./SpectrumPlot.css";

type Props = {
  id: Spectrum;
  readings: Readings;
  choose?: (c: Channel) => void;
  selected?: Channel;
};
export function SpectrumPlot({ id, readings, choose, selected }: Props) {
  const unit = initialUnits[id],
    gradient = useId();
  const values = snapshotBands(id, readings);
  const bounds = useChartScale(id, spectrumBounds(values, unit), scalePolicy(id, unit));
  const bands = spectralBands(id).map((channel) => {
    const { x, width } = bandPosition(id, channel);
    const reading = values.find((r) => r.channel === channel);
    const y = bounds && reading ? yPercent(reading.value, bounds) : undefined;
    return { channel, x, width, reading, y };
  });
  // Close each contiguous numeric run separately. UV bins have extent,
  // and never imply a point wavelength or a sample between bands.
  let lines = "",
    areas = "";
  let previous: { x: number; y: number } | undefined;
  for (const { x, y, width } of bands) {
    if (y === undefined || width) {
      previous = undefined;
      continue;
    }
    if (previous) {
      const mid = (previous.x + x) / 2;
      const segment = "C" + mid + " " + previous.y + " " + mid + " " + y + " " + x + " " + y;
      lines += "M" + previous.x + " " + previous.y + segment;
      areas += "M" + previous.x + " 100V" + previous.y + segment + "V100Z";
    }
    previous = { x, y };
  }
  return (
    <div className="spectrum-plot" data-spectrum={id}>
      <div className="spectrum-axis">
        <strong>{unit}</strong>
        {bounds &&
          Array.from({ length: 5 }, (_, i) => (
            <span key={i} style={{ top: 25 * i + "%" }}>
              {spectrumNumber(bounds.high - ((bounds.high - bounds.low) * i) / 4)}
            </span>
          ))}
        <svg
          className="spectrum-curve"
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="100">
              {bands.map((b) => (
                <stop key={b.channel} offset={b.x + "%"} stopColor={colors[b.channel]} />
              ))}
            </linearGradient>
          </defs>
          <path d={areas} fill={"url(#" + gradient + ")"} opacity=".1" />
          <path
            d={lines}
            stroke={"url(#" + gradient + ")"}
            fill="none"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          {bands.map(({ channel, x, width, y }) =>
            width && y !== undefined ? (
              <g key={channel}>
                <rect
                  x={x - width / 2}
                  width={width}
                  y={y}
                  height={100 - y}
                  fill={colors[channel]}
                  opacity=".12"
                />
                <path
                  d={"M" + (x - width / 2) + " " + y + "h" + width}
                  stroke={colors[channel]}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="3"
                />
              </g>
            ) : null,
          )}
        </svg>
        {!bounds && <div role="status">No valid measurements</div>}
        {bands.map(({ channel, x, y, reading }, i) => {
          const info = reading
            ? [
                channel,
                rangeLabel(channel),
                spectrumNumber(reading.value),
                unit,
                reading.held ? "Retained" : "Measured",
                localLabel(reading.deviceTime, "full", true),
              ].join(" ")
            : channel + " unavailable";
          return (
            <div
              className="spectrum-band"
              key={channel}
              style={{ left: x + "%", color: colors[channel] }}
              data-channel={channel}
              data-time={reading?.deviceTime}
              data-held={reading?.held}
            >
              <span
                className="band-name"
                style={{ top: i % 2 ? "calc(100% + 2.1em)" : "calc(100% + .6em)" }}
              >
                {channel}
              </span>
              {reading && y !== undefined && (
                <button
                  type="button"
                  aria-label={info}
                  aria-pressed={choose ? selected === channel : undefined}
                  style={{ top: y + "%" }}
                  onClick={() => choose?.(channel)}
                >
                  <span className="band-value" style={{ bottom: i % 2 ? "2.2em" : "1em" }}>
                    {spectrumNumber(reading.value)}
                  </span>
                  <span
                    className="band-detail"
                    style={{
                      left: x > 55 ? "auto" : 0,
                      right: x > 55 ? 0 : "auto",
                      top: y > 50 ? "auto" : "1.7em",
                      bottom: y > 50 ? "1.7em" : "auto",
                    }}
                  >
                    {rangeLabel(channel)} · {spectrumNumber(reading.value)} {unit}
                    <br />
                    {reading.held ? "Retained" : "Measured"} ·{" "}
                    {localLabel(reading.deviceTime, "full", true)}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="spectrum-caption">Wavelength (nm)</div>
      <div className="spectrum-key">
        <span>Measured</span>
        {values.some((v) => v.held) && <span>Retained</span>}
        <span title="No baseline supplied">Baseline —</span>
      </div>
    </div>
  );
}
