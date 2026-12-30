import React from 'react';
import { SkeletonChart, SkeletonStatCards } from '../ui/skeleton';

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      {/* Las dos filas de tarjetas de métricas */}
      <SkeletonStatCards count={4} className="mb-4 md:grid-cols-2" />
      <SkeletonStatCards count={4} className="mb-8 md:grid-cols-2" />

      {/* Gráficos a ancho completo */}
      <SkeletonChart height={300} className="mb-8" />
      <SkeletonChart height={300} className="mb-8" />
    </div>
  );
}
