import React, { useState } from "react";
import { Image } from "@/components/ui/image";

export default function NodeImage({ node, className = "", fittingType = "fill" }) {
  const [broken, setBroken] = useState(false);
  if (!node?.image_url || broken) return null;
  return (
    <Image
      src={node.image_url}
      alt={node.label || ""}
      className={className}
      fittingType={fittingType}
      onError={() => setBroken(true)}
    />
  );
}