// iPhone などのホーム画面用アイコン（180×180）。ロゴマークを白地に置く。
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        <svg width="124" height="124" viewBox="40 40 900 900">
          <path fill="#1F5EAA" d="M596 52V451c-105-8-212 31-274 177-6 15-13 13-13-5V289c0-56 28-101 73-133L596 52Z" />
          <path fill="#1F5EAA" d="M294 507c-112 69-211 169-241 287-24 94 28 143 108 130 120-19 220-74 315-147-69-18-126-47-162-91-31-38-34-113-20-179Z" />
          <path fill="#383838" d="M617 354c80 30 139 89 157 178l-167-78v-96c0-6 4-7 10-4Z" />
          <path fill="#383838" d="M610 477c126 50 239 125 288 226 24 49 28 119 20 231L510 776c58-23 99-62 112-108 17-59 7-129-12-191Z" />
          <path fill="#383838" d="M349 874c78-13 164-46 266-82l-109-18c-44 48-99 80-157 100Z" />
        </svg>
      </div>
    ),
    size,
  );
}
