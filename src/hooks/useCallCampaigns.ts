import { useEffect, useState } from 'react';
import { CallCampaign, getCallCampaigns } from '../services/api/calls';

/** Valor del filtro para las llamadas que no salieron de ninguna campaña. */
export const NO_CAMPAIGN = 'none';

export const campaignName = (c: CallCampaign): string => c.name?.trim() || 'Campaña sin nombre';

/** Fecha de lanzamiento, "03/12/2026". null si no se sabe. */
export function campaignDate(c: CallCampaign): string | null {
  const date = c.launched_at ? new Date(c.launched_at) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** "PL Rep 03.12 · 03/12/2026": hay campañas con el mismo nombre, la fecha las distingue. */
export const campaignLabel = (c: CallCampaign): string => [campaignName(c), campaignDate(c)].filter(Boolean).join(' · ');

/** Campañas con llamadas del cliente, de la más nueva a la más vieja. Vacío = no mostrar el filtro. */
export function useCallCampaigns(clientId?: string | null): CallCampaign[] {
  const [campaigns, setCampaigns] = useState<CallCampaign[]>([]);
  useEffect(() => {
    setCampaigns([]);
    if (!clientId) return;
    let alive = true;
    getCallCampaigns(clientId)
      .then((list) => { if (alive) setCampaigns(list); })
      .catch(() => { /* sin la lista, el filtro no se muestra */ });
    return () => { alive = false; };
  }, [clientId]);
  return campaigns;
}
