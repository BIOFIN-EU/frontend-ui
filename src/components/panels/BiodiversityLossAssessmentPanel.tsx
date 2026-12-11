// components/panels/BiodiversityLossAssessmentPanel.tsx
import React from "react";
import { X, ShieldAlert } from "lucide-react";
import type { RiskThresholds as Thresholds } from "@/types/risk";

/**
 * Threshold semantics
 * -------------------
 * Each threshold is the UPPER bound of its class, as a fraction in [0, 1].
 * Example: { low: 0.33, medium: 0.66, high: 1.0 } gives
 *   low    : 0.00 <= v < 0.33
 *   medium : 0.33 <= v < 0.66
 *   high   : 0.66 <= v <= 1.00
 * Classes are half-open intervals [lower, upper), matching the backend
 * rule `if value < threshold` in `_class_from_value_and_thresholds`,
 * so every value belongs to exactly one class.
 */
const SCALE_MIN = 0;
const SCALE_MAX = 1;

interface Segment {
  label: string;
  start: number; // lower bound (inclusive)
  end: number; // upper bound (exclusive)
}

function buildSegments(thresholds: Record<string, number>): Segment[] {
  const ordered = Object.entries(thresholds)
    .filter(([, upper]) => Number.isFinite(upper))
    .sort((a, b) => a[1] - b[1]);

  return ordered.map(([label, upper], index) => ({
    label,
    start: index === 0 ? SCALE_MIN : ordered[index - 1][1],
    end: upper,
  }));
}

function getClassLabel(value: number, segments: Segment[]): string {
  if (segments.length === 0) return "unknown";
  // First class whose upper bound is strictly greater than the value
  // (same rule as the backend). Values >= the last bound fall into the
  // last (highest) class.
  const match = segments.find((segment) => value < segment.end);
  return (match ?? segments[segments.length - 1]).label;
}

function prettifyLabel(label: string) {
  return label
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatOneDecimalPercent(value: number) {
  return `${(value * 100).toFixed(1)}`;
}

function formatRange(segment: Segment, index: number, count: number) {
  const lower = formatOneDecimalPercent(segment.start);
  const upper = formatOneDecimalPercent(segment.end);

  if (index === 0) return `< ${upper}`;
  if (index === count - 1 && segment.end >= SCALE_MAX) return `≥ ${lower}`;
  return `≥ ${lower}, < ${upper}`;
}

function segmentTone(label: string) {
  switch (label) {
    case "low":
      return "from-accent-500 to-accent-400";
    case "medium-low":
      return "from-lime-500 to-yellow-400";
    case "medium":
      return "from-yellow-500 to-warning-400";
    case "medium-high":
      return "from-orange-500 to-orange-400";
    case "high":
      return "from-danger-500 to-rose-500";
    default:
      return "from-fg/20 to-fg/10";
  }
}

function badgeTone(label: string) {
  switch (label) {
    case "low":
      return "bg-accent-500/10 text-accent-200 ring-accent-400/20";
    case "medium-low":
      return "bg-lime-500/10 text-lime-400 ring-lime-500/20";
    case "medium":
      return "bg-yellow-500/10 text-warning-400 ring-warning-400/20";
    case "medium-high":
      return "bg-orange-500/10 text-orange-400 ring-orange-400/20";
    case "high":
      return "bg-danger-500/10 text-danger-400 ring-danger-400/20";
    default:
      return "bg-fg/10 text-fg/70 ring-fg/10";
  }
}

function ThresholdScale({
  value,
  thresholds,
}: {
  value: number;
  thresholds: Record<string, number>;
}) {
  const segments = buildSegments(thresholds);
  const scaleSpan = SCALE_MAX - SCALE_MIN;

  const markerPosition = Math.min(
    Math.max(((value - SCALE_MIN) / scaleSpan) * 100, 0),
    100
  );
  const activeKey = getClassLabel(value, segments);
  const activeLabel = prettifyLabel(activeKey);

  return (
    <div className="rounded-2xl surface-card p-4 sm:p-5 ring-1 ring-fg/5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-eyebrow tracking-[0.2em]">
            Vulnerability linguistic thresholds
          </p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight">
            Biodiversity vulnerability scale
          </h3>
        </div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeTone(
            activeKey
          )}`}
        >
          {activeLabel}
        </div>
      </div>

      <p className="mb-4 text-sm leading-6 text-fg/65">
        The raster mean is shown on the linguistic threshold scale as a percentage.
      </p>

      <div className="rounded-xl border border-fg/10 bg-shade/30 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-fg/45">
              Current position
            </p>
            <p className="mt-1 text-3xl font-semibold text-fg">
              {formatOneDecimalPercent(value)}
            </p>
          </div>
        </div>

        <div className="relative">
          <div className="flex h-6 overflow-hidden rounded-full border border-fg/10 bg-fg/5">
            {segments.map((segment) => (
              <div
                key={segment.label}
                className={`h-full bg-gradient-to-r ${segmentTone(segment.label)}`}
                // True proportional width: no artificial minimum.
                style={{
                  width: `${((segment.end - segment.start) / scaleSpan) * 100}%`,
                }}
                title={`${prettifyLabel(segment.label)}: ${formatOneDecimalPercent(
                  segment.start
                )}% – ${formatOneDecimalPercent(segment.end)}%`}
              />
            ))}
          </div>

          <div
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${markerPosition}%` }}
          >
            <div className="flex flex-col items-center">
              <div className="mb-1 rounded-full border border-accent-300/40 bg-deep-2 px-2.5 py-1 text-[10px] font-semibold text-accent-200 shadow-lg">
                {formatOneDecimalPercent(value)}
              </div>
              <div className="h-8 w-[2px] bg-fg" />
              <div className="h-3.5 w-3.5 rounded-full border-2 border-fg bg-accent-400 shadow-glow-accent" />
            </div>
          </div>
        </div>

        <div
          className="mt-5 grid gap-2 grid-cols-1 sm:grid-cols-[repeat(var(--n-classes),minmax(0,1fr))]"
          style={{ "--n-classes": segments.length } as React.CSSProperties}
        >
          {segments.map((segment, index) => {
            const isCurrent = segment.label === activeKey;

            return (
              <div
                key={segment.label}
                className={`rounded-2xl border px-3 py-3 ring-1 ${
                  isCurrent
                    ? "border-accent-400/30 bg-accent-500/10 ring-accent-400/20"
                    : "border-fg/10 bg-fg/[0.03] ring-fg/5"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-fg/55">
                  {prettifyLabel(segment.label)}
                </p>
                <p className="mt-1 text-sm font-semibold text-fg">
                  {formatRange(segment, index, segments.length)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface BiodiversityLossAssessmentPanelProps {
  dataType: string;
  onClose: () => void;
  riskMean?: number;
  thresholds?: Thresholds;
  caseData?: {
    risk_model: string;
    period: string;
    risk_type: string;
    sri_logic_type: string;
    sri_correction_method: string | null;
  };
}

export default function BiodiversityLossAssessmentPanel({
  onClose,
  riskMean,
  thresholds,
  caseData,
}: BiodiversityLossAssessmentPanelProps) {
  // Values are passed from page.tsx; no hardcoded fallbacks.
  const vulnerabilityValue = riskMean;
  const vulnerabilityThresholds = thresholds;
  const hasScore =
    typeof vulnerabilityValue === "number" &&
    Number.isFinite(vulnerabilityValue) &&
    vulnerabilityThresholds !== undefined;

  return (
    <>
      {/* Header */}
      <div className="sticky top-0 flex items-center justify-between border-b border-fg/10 bg-shade/30 backdrop-blur-md p-5">
        <div>
          <p className="text-eyebrow tracking-[0.2em]">Assessment Details</p>
          <div className="flex items-center gap-2 mt-1">
            <ShieldAlert className="h-5 w-5 text-danger-400" />
            <h2 className="text-2xl font-semibold tracking-tight">
              Biodiversity Loss Assessment
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assessment panel"
          className="rounded-full p-2 hover:bg-fg/10 transition-colors ring-1 ring-fg/10"
        >
          <X className="h-5 w-5 text-fg/70" />
        </button>
      </div>

      {/* Content */}
      <div className="h-[calc(100%-80px)] overflow-y-auto p-6 space-y-6 pb-32">
        {hasScore ? (
          <ThresholdScale
            value={vulnerabilityValue}
            thresholds={vulnerabilityThresholds}
          />
        ) : (
          <p className="text-sm text-fg/60">
            No vulnerability score is available for this location.
          </p>
        )}

        {/* Assessment criteria */}
        <div className="rounded-2xl surface-card p-4 sm:p-5 ring-1 ring-fg/5">
          <h3 className="text-lg font-semibold text-accent-200 mb-3">
            Assessment Criteria
          </h3>
          <p className="text-sm leading-relaxed text-fg/70">
            This assessment evaluates the vulnerability of biodiversity to loss based on habitat degradation, species population trends, and ecosystem fragmentation indicators. The vulnerability scale combines multiple data sources including CHI (Critical Habitat Index), PAI (Protected Area Index), and SRI (Species Richness Index).
          </p>

          {/* Model configuration */}
          <div className="mt-4 pt-4 border-t border-fg/10">
            <h4 className="text-sm font-semibold text-accent-200 mb-2">
              Model Configuration
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-fg/45">Vulnerability Index</p>
                <p className="text-fg/80 font-medium">{caseData?.risk_model}</p>
              </div>
              <div>
                <p className="text-xs text-fg/45">Time Period</p>
                <p className="text-fg/80 font-medium">
                  {caseData?.period ?? "Current"}
                </p>
              </div>
              <div>
                <p className="text-xs text-fg/45">SRI Logic</p>
                <p className="text-fg/80 font-medium">
                  {caseData?.sri_logic_type} / {caseData?.sri_correction_method ?? "HFI"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Score interpretation */}
        <div className="rounded-2xl surface-card p-4 sm:p-5 ring-1 ring-fg/5">
          <h3 className="text-lg font-semibold text-accent-200 mb-3">
            Score Interpretation
          </h3>

          <div className="mb-4">
            <h4 className="text-sm font-semibold text-danger-400 mb-2">
              High Vulnerability Meaning
            </h4>
            <p className="text-sm leading-relaxed text-fg/70">
              The biodiversity vulnerability score represents the susceptibility to irreversible ecosystem degradation and species decline under current land-use and climate trajectories. A higher vulnerability value indicates greater exposure to biodiversity loss drivers, suggesting material negative impacts on natural capital assets. In the absence of targeted Nature Positive interventions, regions exhibiting elevated vulnerability scores face heightened likelihood of biodiversity depreciation, potentially affecting ecosystem service valuations and long-term portfolio sustainability.
            </p>
          </div>

          <div className="mb-4 pt-3 border-t border-fg/10">
            <h4 className="text-sm font-semibold text-accent-400 mb-2">
              Low Vulnerability Meaning
            </h4>
            <p className="text-sm leading-relaxed text-fg/70">
              Conversely, a lower vulnerability score suggests relatively stable ecological conditions with reduced pressure on biodiversity assets. Such regions demonstrate greater resilience to anthropogenic and climatic stressors, indicating lower likelihood of imminent ecosystem service degradation. These areas may require primarily Passive Protection strategies rather than intensive Active Restoration, potentially representing lower-cost conservation opportunities with established natural capital buffers.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
