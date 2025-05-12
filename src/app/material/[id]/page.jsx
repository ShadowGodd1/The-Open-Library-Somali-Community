"use client";
import React from "react";
import { useParams } from "next/navigation";
import StaticMaterialDetail from "./static-detail";

export default function MaterialDetailPage() {
  const params = useParams();
  const materialId = params.id;

  return <StaticMaterialDetail materialId={materialId} />;
}
