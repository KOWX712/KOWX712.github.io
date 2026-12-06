import type { ComponentType, CSSProperties } from "react";
import AntigravityColor from "@lobehub/icons/es/Antigravity/components/Color";
import ClaudeCodeColor from "@lobehub/icons/es/ClaudeCode/components/Color";
import CodexColor from "@lobehub/icons/es/Codex/components/Color";
import HermesAgentMono from "@lobehub/icons/es/HermesAgent/components/Mono";
import OpenCodeMono from "@lobehub/icons/es/OpenCode/components/Mono";

type IconProps = { size: number };

function createAvatarIcon(
  MonoIcon: ComponentType<{ size?: number | string; color?: string; style?: CSSProperties }>,
  background: string,
  color: string,
  scale: number,
  label: string,
): ComponentType<IconProps> {
  return function SkillAvatarIcon({ size }: IconProps) {
    return (
      <span
        aria-label={label}
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full"
        style={{
          width: size,
          height: size,
          background,
          color,
        }}
      >
        <MonoIcon size={size} color={color} style={{ transform: `scale(${scale})` }} />
      </span>
    );
  };
}

export const AntigravityIcon: ComponentType<IconProps> = AntigravityColor;
export const OpenCodeIcon = createAvatarIcon(OpenCodeMono, "#000", "#fff", 0.75, "opencode");
export const CodexIcon: ComponentType<IconProps> = CodexColor;
export const ClaudeCodeIcon: ComponentType<IconProps> = ClaudeCodeColor;
export const HermesAgentIcon = createAvatarIcon(HermesAgentMono, "#fff", "#000", 0.75, "Hermes Agent");
