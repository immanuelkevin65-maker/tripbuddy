import Link from 'next/link'
import { Download, EyeOff, Heart, Lock } from 'lucide-react'
import { MediaUploader } from '@/components/uploader'
import { Badge, Card, CardTitle, Empty, Notice, PageHeader, Progress, buttonClass } from '@/components/ui'
import { CopyButton, Submit } from '@/components/client'
import { fmtDateTime } from '@/lib/time'
import { cn } from '@/lib/cn'
import { appUrl } from '@/server/members'
import { mediaData, mediaLimits } from '@/server/media'
import { captionAction, favouriteAction, folderVisibilityAction, removeMediaAction } from '@/app/actions'
import { withTrip, type PageProps } from '../ctx'

const mb = (n: number) => (n / 1048576 < 10 ? (n / 1048576).toFixed(1) : Math.round(n / 1048576)) + ' MB'

export default async function Memories({ params, searchParams }: PageProps) {
  const { id } = await params
  const { folder: sel = 'all' } = await searchParams
  const { ctx, m, restricted } = await withTrip(id, async (q, ctx) => ({ ctx, m: await mediaData(q, ctx),
    restricted: (await q<{ folder_id: string }>(`select folder_id from media_permissions where trip_id = $1 and member_id is null and not can_view`, [id])).map((r) => r.folder_id) }))
  const { trip, isOrganiser, me } = ctx
  const lim = mediaLimits(), base = `/t/${id}/memories`
  const visible = m.folders.filter((f: any) => f.can_view)
  const groups: [string, any[]][] = [['Day by day', visible.filter((f: any) => f.kind === 'day')], ['Group', visible.filter((f: any) => f.kind === 'group')], ['Member uploads', visible.filter((f: any) => f.kind === 'member')]]
  const files = sel === 'fav' ? m.files.filter((f: any) => f.favourite) : sel === 'all' ? m.files : m.files.filter((f: any) => f.folder_id === sel)
  const current = m.folders.find((f: any) => f.id === sel)
  const tab = (key: string, label: string, n: number, extra?: React.ReactNode) => (
    <Link key={key} href={`${base}?folder=${key}`} aria-current={sel === key ? 'page' : undefined}
      className={cn('flex items-center gap-2 rounded-xl px-3 py-2 text-sm', sel === key ? 'bg-accent-soft font-medium text-accent-deep' : 'text-ink/75 hover:bg-wash')}>
      <span className="min-w-0 flex-1 truncate">{label}</span>{extra}<span className="num text-xs text-muted">{n}</span></Link>
  )
  return (
    <div className="space-y-6">
      <PageHeader title="Memories" lead="One private library for the whole trip. Only members of this trip can open anything here."
        action={<CopyButton text={`${appUrl()}${base}`} label="Copy shared-album link" />} />
      {trip.is_sample && <Notice tone="warn">The pictures in this sample trip are generated placeholder images, not photographs.</Notice>}
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <Card className="self-start p-3 sm:p-3">
          <nav aria-label="Folders" className="space-y-0.5">
            {tab('all', 'Everything', m.files.length)}
            {tab('fav', 'My favourites', m.files.filter((f: any) => f.favourite).length, <Heart className="h-3.5 w-3.5 text-bad" aria-hidden />)}
            {groups.map(([label, fs]) => fs.length > 0 && (
              <div key={label}><div className="px-3 pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider text-muted">{label}</div>
                {fs.map((f: any) => tab(f.id, f.owner_member_id === me.id ? `${f.name} (you)` : f.name, m.files.filter((x: any) => x.folder_id === f.id).length, restricted.includes(f.id) ? <Lock className="h-3 w-3 text-muted" aria-label="Restricted" /> : null))}</div>
            ))}
          </nav>
          <div className="mt-4 border-t border-line px-3 pt-3 text-xs text-muted"><Progress value={(m.used / lim.quotaBytes) * 100} className="mb-1.5 h-1.5" />{mb(m.used)} of {mb(lim.quotaBytes)} used</div>
        </Card>
        <div className="space-y-6">
          {!trip.closed_at && !['declined', 'withdrawn'].includes(me.status) && (
            <Card><CardTitle hint="Day and group folders are open to every traveller. Member folders belong to that member.">Add photos and videos</CardTitle>
              <MediaUploader tripId={id} folders={m.folders.filter((f: any) => f.can_upload).map((f: any) => ({ id: f.id, name: f.owner_member_id === me.id ? `${f.name} (my folder)` : f.name }))}
                defaultFolder={current?.id} maxMb={lim.maxFileBytes / 1048576} accept={lim.types.join(',')} /></Card>
          )}
          {isOrganiser && current && current.kind === 'member' && !trip.closed_at && (
            <form action={folderVisibilityAction} className="flex flex-wrap items-center gap-3 rounded-2xl bg-wash/70 px-4 py-3 text-sm">
              <input type="hidden" name="tripId" value={id} /><input type="hidden" name="folderId" value={current.id} /><input type="hidden" name="visible" value={restricted.includes(current.id) ? 'on' : ''} />
              <EyeOff className="h-4 w-4 text-muted" /><span className="flex-1">{restricted.includes(current.id) ? 'Only you and the owner can see this folder.' : 'Every trip member can browse this folder.'}</span>
              <Submit size="sm" variant="outline">{restricted.includes(current.id) ? 'Share with all members' : 'Restrict to owner'}</Submit></form>
          )}
          {files.length === 0 ? <Empty title={sel === 'fav' ? 'No favourites yet' : 'Nothing here yet'}>{sel === 'fav' ? 'Tap the heart on any photo to keep it here.' : 'Uploads appear here for every member who is allowed to see this folder.'}</Empty> : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {files.map((f: any) => {
                const mine = f.uploader_member_id === me.id, src = `/api/files/media/${f.id}`
                return (
                  <li key={f.id} className="group overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
                    <a href={src} target="_blank" className="relative block aspect-[4/3] bg-wash">
                      {f.mime.startsWith('video/') ? <video src={src} preload="metadata" controls className="h-full w-full object-cover" /> : <img src={src} alt={f.caption || f.filename} loading="lazy" className="h-full w-full object-cover" />}
                      {f.is_sample && <Badge tone="warn" className="absolute left-2 top-2">Sample</Badge>}
                    </a>
                    <div className="p-3">
                      <div className="truncate text-sm font-medium">{f.caption || f.filename}</div>
                      <div className="truncate text-xs text-muted">{f.uploader.split(' ')[0]} · {fmtDateTime(f.created_at)}</div>
                      <div className="mt-2 flex items-center gap-1">
                        <form action={favouriteAction}><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={f.id} />
                          <button aria-label={f.favourite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={f.favourite} className="rounded-full p-1.5 hover:bg-wash"><Heart className={cn('h-4 w-4', f.favourite ? 'fill-bad text-bad' : 'text-muted')} /></button></form>
                        <a href={`${src}?download`} aria-label={`Download ${f.filename}`} className="rounded-full p-1.5 text-muted hover:bg-wash hover:text-ink"><Download className="h-4 w-4" /></a>
                        {(mine || isOrganiser) && !trip.closed_at && (
                          <details className="relative ml-auto"><summary className={buttonClass({ variant: 'ghost', size: 'sm' }, 'h-7 px-2')}>Edit</summary>
                            <div className="absolute bottom-9 right-0 z-10 w-60 rounded-2xl border border-line bg-raised p-3 shadow-xl">
                              <form action={captionAction} className="flex gap-1.5"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={f.id} /><input className="input h-8 text-[13px]" name="caption" defaultValue={f.caption ?? ''} placeholder="Caption" aria-label="Caption" /><Submit size="sm">Save</Submit></form>
                              <form action={removeMediaAction} className="mt-2"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={f.id} /><Submit size="sm" variant="danger" confirm="Remove this from the trip library?">Remove</Submit></form>
                            </div></details>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
