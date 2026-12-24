import type { T } from "./client";
export const stages = [
  "QUOTE_REQUESTED",
  "QUOTED",
  "CONFIRMED",
  "FABRIC_RECEIVED",
  "CUTTING",
  "STITCHING",
  "QUALITY_CHECK",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
];
export const stageNames = (t: T) => [
  t("Quote requested", "भाव मांगा", "दर मागितला"),
  t("Quoted", "कीमत बताई गई", "दर कळवला"),
  t("Confirmed", "पुष्टि हुई", "पुष्टी झाली"),
  t("Fabric received", "कपड़ा मिला", "कापड मिळाले"),
  t("Cutting", "कटाई", "कापणी"),
  t("Stitching", "सिलाई", "शिलाई"),
  t("Quality check", "जांच", "तपासणी"),
  t("Ready", "तैयार", "तयार"),
  t("Delivered", "दिया गया", "दिले"),
  t("Completed", "पूर्ण", "पूर्ण"),
];
