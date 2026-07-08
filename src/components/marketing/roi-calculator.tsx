"use client";

import { useState } from "react";
import { PLAN_ORDER, PLANS, type PlanId } from "@config/plans";

function planForVolume(videos: number): PlanId {
  for (const id of PLAN_ORDER) {
    if (videos <= PLANS[id].videosPerMonth) return id;
  }
  return "group";
}

const aud = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

/**
 * "Do the maths": cars videoed per month x what a videographer charges,
 * against the plan that covers that volume. All inputs are the dealer's
 * own assumptions; the arithmetic is just arithmetic.
 */
export function RoiCalculator() {
  const [videos, setVideos] = useState(12);
  const [rate, setRate] = useState(250);

  const plan = PLANS[planForVolume(videos)];
  const videographerCost = videos * rate;
  const saving = videographerCost - plan.priceAud;

  const videosFill = ((videos - 1) / (40 - 1)) * 100;
  const rateFill = ((rate - 100) / (500 - 100)) * 100;

  return (
    <div className="panel rounded-2xl p-6 sm:p-8">
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-9">
          <div>
            <div className="flex items-end justify-between">
              <label
                htmlFor="roi-videos"
                className="text-sm font-semibold text-primary"
              >
                Cars you video each month
              </label>
              <span className="font-display text-3xl text-accent">{videos}</span>
            </div>
            <input
              id="roi-videos"
              type="range"
              min={1}
              max={40}
              value={videos}
              onChange={(e) => setVideos(Number(e.target.value))}
              className="slider mt-4"
              style={{ "--fill": `${videosFill}%` } as React.CSSProperties}
            />
            <div className="mt-1.5 flex justify-between text-xs text-secondary/60">
              <span>1</span>
              <span>40</span>
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between">
              <label
                htmlFor="roi-rate"
                className="text-sm font-semibold text-primary"
              >
                What a videographer charges per car
              </label>
              <span className="font-display text-3xl text-primary">{aud(rate)}</span>
            </div>
            <input
              id="roi-rate"
              type="range"
              min={100}
              max={500}
              step={10}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="slider mt-4"
              style={{ "--fill": `${rateFill}%` } as React.CSSProperties}
            />
            <div className="mt-1.5 flex justify-between text-xs text-secondary/60">
              <span>$100</span>
              <span>$500</span>
            </div>
          </div>
        </div>

        <div className="panel flex flex-col items-center justify-center rounded-xl px-6 py-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary/60">
            Videographer, per month
          </p>
          <p className="mt-2 font-display text-5xl text-primary">
            {aud(videographerCost)}
          </p>
          <p className="mt-4 text-sm text-secondary">
            minus the {plan.name} plan at {aud(plan.priceAud)}/mo
          </p>
          <p className="mt-2 font-display text-3xl text-accent">
            {saving > 0 ? `${aud(saving)} back in your pocket` : "You shoot a lot of video"}
          </p>
          <p className="mt-3 text-xs text-secondary/60">
            {plan.videosPerMonth} videos per month on {plan.name}, based on your
            numbers above
          </p>
        </div>
      </div>
    </div>
  );
}
