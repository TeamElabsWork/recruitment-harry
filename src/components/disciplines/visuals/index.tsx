"use client";

import type { ComponentType } from "react";
import { AiVisual } from "./AiVisual";
import { AndroidVisual } from "./AndroidVisual";
import { CloudVisual } from "./CloudVisual";
import { CyberVisual } from "./CyberVisual";
import { DataVisual } from "./DataVisual";
import { GameVisual } from "./GameVisual";
import { GraphicVisual } from "./GraphicVisual";
import { IotVisual } from "./IotVisual";
import { JavaVisual } from "./JavaVisual";
import { MarketingVisual } from "./MarketingVisual";
import { PhotoVisual } from "./PhotoVisual";
import type { VisualProps } from "./shared";
import { UiuxVisual } from "./UiuxVisual";
import { VentureVisual } from "./VentureVisual";
import { WebVisual } from "./WebVisual";
import { WritingVisual } from "./WritingVisual";

const VISUALS: Record<string, ComponentType<VisualProps>> = {
  competitive: JavaVisual,
  app: AndroidVisual,
  video: PhotoVisual,
  social: MarketingVisual,
  iot: IotVisual,
  web: WebVisual,
  ai: AiVisual,
  android: AndroidVisual,
  java: JavaVisual,
  cloud: CloudVisual,
  cyber: CyberVisual,
  data: DataVisual,
  game: GameVisual,
  uiux: UiuxVisual,
  graphic: GraphicVisual,
  photo: PhotoVisual,
  writing: WritingVisual,
  marketing: MarketingVisual,
  venture: VentureVisual,
};

export interface DomainVisualProps extends VisualProps {
  /** a domain id from HOUSES[].domains */
  visual: string;
}

/** The signature animated plate for a domain. Fills its parent; give the parent an aspect ratio. */
export function DomainVisual({ visual, ...props }: DomainVisualProps) {
  const V = VISUALS[visual];
  return V ? <V {...props} /> : null;
}

export type { VisualProps };
