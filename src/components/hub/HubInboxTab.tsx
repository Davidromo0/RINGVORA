import React, { useMemo, useState } from 'react';
import { Archive, Inbox, X } from '../ui/icons';
import {
  NotificationPriority,
  classifyInboxPriority,
  sortMessagesByPriority,
} from '../../engine/weeklyOps';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardHeader, EmptyState, Tabs } from '../ui';
import { InboxFilter, InboxMessage } from './buildInboxMessages';

type PriorityFilter = 'todas' | NotificationPriority;

interface HubInboxTabProps {
  inboxFilter: InboxFilter;
  onChangeFilter: (f: InboxFilter) => void;
  inboxCounts: Record<InboxFilter, number>;
  filteredMessages: InboxMessage[];
  selectedMessage: InboxMessage | null;
  onSelectMessage: (id: string) => void;
  hasPendingEvent: boolean;
  hasUrgentExpiry: boolean;
  inDebt: boolean;
  onDismissAlert: (alertId: string) => void;
  onDismissAllNonUrgentAlerts?: () => void;
}

export const HubInboxTab: React.FC<HubInboxTabProps> = ({
  inboxFilter,
  onChangeFilter,
  inboxCounts,
  filteredMessages,
  selectedMessage,
  onSelectMessage,
  hasPendingEvent,
  hasUrgentExpiry,
  inDebt,
  onDismissAlert,
  onDismissAllNonUrgentAlerts,
}) => {
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('todas');

  const priorityCounts = useMemo(() => {
    const counts: Record<PriorityFilter, number> = {
      todas: filteredMessages.length,
      alta: 0,
      media: 0,
      baja: 0,
    };
    for (const msg of filteredMessages) {
      counts[classifyInboxPriority(msg)] += 1;
    }
    return counts;
  }, [filteredMessages]);

  const triagedMessages = useMemo(() => {
    const sorted = sortMessagesByPriority(filteredMessages);
    if (priorityFilter === 'todas') return sorted;
    return sorted.filter((m) => classifyInboxPriority(m) === priorityFilter);
  }, [filteredMessages, priorityFilter]);

  const dismissableCount = useMemo(
    () =>
      filteredMessages.filter((m) => m.dismissAlertId && classifyInboxPriority(m) !== 'alta')
        .length,
    [filteredMessages]
  );

  const effectiveSelected =
    triagedMessages.find((m) => m.id === selectedMessage?.id) ?? triagedMessages[0] ?? null;

  return (
    <Card padding="md">
      <CardHeader
        title="Bandeja de Entrada"
        subtitle="Priorizada por urgencia: Alta, Media y Baja"
        icon={<Inbox className="w-5 h-5 text-[#E5A93C]" />}
        action={
          <div className="flex items-center gap-2">
            {onDismissAllNonUrgentAlerts && dismissableCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onDismissAllNonUrgentAlerts();
                }}
                className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                Archivar ({dismissableCount})
              </button>
            )}
            <span className="font-mono-tabular text-xs text-slate-400">
              {triagedMessages.length} msg.
            </span>
          </div>
        }
      />

      <div className="mt-4 space-y-2.5">
        <Tabs<InboxFilter>
          value={inboxFilter}
          onChange={(val) => {
            soundEngine.playClick();
            onChangeFilter(val);
          }}
          items={[
            { id: 'todos', label: 'Todos', badge: inboxCounts.todos },
            {
              id: 'gm',
              label: 'GM',
              badge: inboxCounts.gm,
              badgeTone: hasPendingEvent ? 'amber' : 'neutral',
            },
            {
              id: 'agentes',
              label: 'Agentes',
              badge: inboxCounts.agentes,
              badgeTone: hasUrgentExpiry ? 'red' : 'gold',
            },
            {
              id: 'directiva',
              label: 'Directiva',
              badge: inboxCounts.directiva,
              badgeTone: inDebt ? 'red' : 'neutral',
            },
            { id: 'prensa', label: 'Prensa', badge: inboxCounts.prensa },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Triaje por prioridad">
          {(
            [
              { id: 'todas', label: 'Todas', tone: 'neutral' },
              { id: 'alta', label: 'Alta', tone: 'red' },
              { id: 'media', label: 'Media', tone: 'amber' },
              { id: 'baja', label: 'Baja', tone: 'sky' },
            ] as const
          ).map((p) => {
            const active = priorityFilter === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`inbox-priority-${p.id}`}
                onClick={() => {
                  soundEngine.playClick();
                  setPriorityFilter(p.id);
                }}
                className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <span>{p.label}</span>
                <span className="font-mono-tabular text-xs text-slate-300">
                  {priorityCounts[p.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {triagedMessages.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            compact
            icon={<Inbox className="w-5 h-5" />}
            title="Bandeja despejada"
            description="No hay mensajes con esta prioridad en la categoría seleccionada."
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Concise message cards (1 main title + sender + badge + week) */}
          <div className="md:col-span-6 space-y-2 max-h-[500px] overflow-y-auto pr-0.5 min-w-0">
            {triagedMessages.map((msg) => {
              const priority = classifyInboxPriority(msg);
              const selected = effectiveSelected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectMessage(msg.id);
                  }}
                  className={`w-full min-h-[44px] text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    selected
                      ? 'bg-[#1B2230] border-[#E5A93C]/60'
                      : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={msg.tone}>{msg.categoryLabel}</Badge>
                      <Badge
                        tone={
                          priority === 'alta' ? 'red' : priority === 'media' ? 'amber' : 'neutral'
                        }
                      >
                        {priority === 'alta' ? 'Alta' : priority === 'media' ? 'Media' : 'Baja'}
                      </Badge>
                    </div>
                    <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                      S{msg.week}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug flex items-start gap-2">
                    {priority === 'alta' && (
                      <span className="w-2 h-2 rounded-full bg-red-400 mt-1.5 shrink-0" />
                    )}
                    <span className="line-clamp-2">{msg.subject}</span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">{msg.sender}</div>
                </button>
              );
            })}
          </div>

          {/* Reading & action pane */}
          {effectiveSelected && (
            <div className="md:col-span-6 rounded-xl bg-[#0B0E14] border border-white/10 p-4 space-y-4 min-w-0">
              <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={effectiveSelected.tone}>{effectiveSelected.categoryLabel}</Badge>
                    {effectiveSelected.urgent && <Badge tone="red">Urgente</Badge>}
                    <span className="text-xs font-mono-tabular text-slate-400">
                      Semana {effectiveSelected.week}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-xl text-white leading-snug">
                    {effectiveSelected.subject}
                  </h4>
                  <div className="text-xs text-slate-400">De: {effectiveSelected.sender}</div>
                </div>

                {effectiveSelected.dismissAlertId && (
                  <button
                    type="button"
                    aria-label={`Descartar ${effectiveSelected.subject}`}
                    onClick={() => onDismissAlert(effectiveSelected.dismissAlertId!)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#141923] border border-white/10 text-slate-400 hover:text-white shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {effectiveSelected.body}
              </p>

              {(effectiveSelected.onAction || effectiveSelected.onSecondary) && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {effectiveSelected.onAction && effectiveSelected.actionLabel && (
                    <button
                      type="button"
                      onClick={effectiveSelected.onAction}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
                    >
                      {effectiveSelected.actionLabel}
                    </button>
                  )}
                  {effectiveSelected.onSecondary && effectiveSelected.secondaryLabel && (
                    <button
                      type="button"
                      onClick={effectiveSelected.onSecondary}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      {effectiveSelected.secondaryLabel}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
