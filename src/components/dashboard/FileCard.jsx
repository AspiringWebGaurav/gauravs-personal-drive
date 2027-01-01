'use client'

import React, { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Image from 'next/image'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu'
import { RenameDialog } from './RenameDialog'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import {
  MoreHorizontal,
  Download,
  Edit3,
  Trash2,
  Eye,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  FileIcon,
  Loader2,
  ExternalLink,
  CheckCircle2
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { firestoreService } from '@/services/firestoreService'
import { useNotification } from '@/components/providers/NotificationProvider'
import { MobileActions } from '@/components/mobile/MobileActions'
import { useDownload } from '@/hooks/useDownload'
import { useInteraction } from '@/hooks/useInteraction'

// ── Helpers ──────────────────────────────────────────────────────────
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const getFileIcon = (contentType) => {
  const className = "w-10 h-10 text-muted-foreground/60 group-hover:text-primary transition-colors"
  if (contentType?.startsWith('image/')) return <ImageIcon className={className} />
  if (contentType?.startsWith('video/')) return <Video className={className} />
  if (contentType?.startsWith('audio/')) return <Music className={className} />
  if (contentType?.includes('pdf')) return <FileText className={className} />
  if (contentType?.includes('zip') || contentType?.includes('rar')) return <Archive className={className} />
  return <FileIcon className={className} />
}

// ── Component ────────────────────────────────────────────────────────
export const FileCard = React.memo(function FileCard({
  file,
  currentFolder,
  isSelected = false,
  onSelect,
  selectionMode = false,
  onDeleteSuccess,
  onOpenPreview
}) {
  const [isLoading, setIsLoading] = useState(false)
  const [isImageLoading, setIsImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [showRenameDialog, setShowRenameDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const { showSuccess, showError } = useNotification()
  const { downloadFile, isDownloading } = useDownload()

  const isDl = isDownloading(file.downloadURL)

  // ── Preview ────────────────────────────────────────────────────────
  const openPreview = useCallback(() => {
    if (onOpenPreview) {
      onOpenPreview(file)
    }
  }, [file, onOpenPreview])

  // ── Actions ────────────────────────────────────────────────────────
  const handleDownload = async () => {
    if (file.downloadURL) {
      await downloadFile(file.downloadURL, {
        filename: file.filename,
        contentType: file.contentType
      })
    }
  }

  const handleRename = () => setShowRenameDialog(true)
  const handleDelete = () => setShowDeleteDialog(true)

  const handleConfirmDelete = async () => {
    setIsLoading(true)
    try {
      await firestoreService.softDeleteFile(file.id)
      showSuccess('File Trashed', `"${file.filename}" moved to recycle bin`)
      setShowDeleteDialog(false)
      try {
        window.dispatchEvent(new CustomEvent('quota:update'))
        if (onDeleteSuccess) onDeleteSuccess()
      } catch (uiError) {
        console.warn("UI refresh failed after delete:", uiError)
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      showError('Failed to delete file.')
    } finally {
      setIsLoading(false)
    }
  }

  // ── Interactions ───────────────────────────────────────────────────
  const { handlers } = useInteraction({
    onOpen: openPreview,
    onSelect: (e) => {
      if (e?.defaultPrevented) return
      if (onSelect) onSelect(e)
    },
    selectionMode
  })

  const handleCheckboxClick = useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    if (onSelect) onSelect(e)
  }, [onSelect])

  // Whether to show checkbox — show on hover or when selected or in selection mode
  const showCheckbox = selectionMode || isSelected

  // ── File preview thumbnail ─────────────────────────────────────────
  const getFilePreview = (file) => {
    if (file.contentType?.startsWith('image/') && file.downloadURL && !imageError) {
      return (
        <div className="relative h-full min-h-[72px] w-full overflow-hidden rounded-lg bg-[var(--surface-muted)]">
          {isImageLoading && (
            <div className="absolute inset-0 z-10 animate-pulse bg-[var(--surface-muted)]" />
          )}
          <Image
            src={file.downloadURL}
            alt={file.filename}
            fill
            unoptimized
            decoding="async"
            className={`object-cover transition-opacity duration-200 ${
              isImageLoading ? 'opacity-0' : 'opacity-100'
            }`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            loading="lazy"
            onLoad={() => setIsImageLoading(false)}
            onError={() => {
              setIsImageLoading(false)
              setImageError(true)
            }}
          />
        </div>
      )
    }

    return (
      <div className="flex h-full min-h-[72px] w-full items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-subtle)]">
        {getFileIcon(file.contentType || '')}
      </div>
    )
  }

  return (
    <>
      <div
        className="gpd-item-card group relative h-full transition-transform duration-100 active:scale-[0.985]"
        {...handlers}
      >
        <div
          className={`group flex h-full flex-col justify-between overflow-hidden rounded-xl border transition-colors cursor-pointer select-none ${
            isSelected
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]'
          }`}
        >
          <div className="relative flex flex-1 flex-col p-3 pb-2 min-h-0">
            {/* Selection Checkbox — shown strictly when selection mode is enabled */}
            {showCheckbox ? (
              <button
                type="button"
                onClick={handleCheckboxClick}
                aria-label={isSelected ? 'Deselect' : 'Select'}
                className={`absolute top-2 left-2 z-20 flex h-5 w-5 items-center justify-center rounded border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-elevated)]'
                }`}
              >
                {isSelected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              </button>
            ) : null}

            <div className="min-h-0 flex-1 overflow-hidden">
              {getFilePreview(file)}
            </div>

            <div className="mt-2 flex items-end justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3
                  className="truncate text-[13px] font-semibold leading-snug text-[var(--fg)]"
                  title={file.filename}
                >
                  {file.filename}
                </h3>
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--fg-subtle)]">
                  <span>{formatFileSize(file.size)}</span>
                  <span className="opacity-40">·</span>
                  <span className="truncate">
                    {file.createdAt && formatDistanceToNow(file.createdAt.toDate(), { addSuffix: true })}
                  </span>
                </div>
              </div>

              <div className="hidden shrink-0 md:block">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="More actions"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--fg-subtle)] opacity-0 transition-all hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100 cursor-pointer"
                      disabled={isLoading}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isLoading || isDl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="z-[100] w-44 rounded-xl border border-zinc-200/90 bg-white p-1.5 text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-[#18181b] dark:text-zinc-100"
                  >
                    <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">File Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openPreview() }} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); window.open(file.downloadURL, '_blank', 'noopener,noreferrer') }} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                      <ExternalLink className="h-3.5 w-3.5" /> Open in New Tab
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDownload() }} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                      {isDl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} Download
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1 bg-zinc-200/80 dark:bg-zinc-800" />
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRename() }} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                      <Edit3 className="h-3.5 w-3.5" /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1 bg-zinc-200/80 dark:bg-zinc-800" />
                    <DropdownMenuItem
                      onClick={(e) => { e.stopPropagation(); handleDelete() }}
                      className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs text-red-600 dark:text-red-400 focus:bg-red-50 focus:text-red-600 dark:focus:bg-red-950/30"
                      disabled={isLoading}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="block shrink-0 md:hidden">
                <MobileActions
                  file={file}
                  onDelete={() => setShowDeleteDialog(true)}
                  onRename={() => setShowRenameDialog(true)}
                >
                  <button
                    type="button"
                    aria-label="More actions"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] md:h-7 md:w-7 cursor-pointer"
                    disabled={isLoading}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isLoading || isDl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                  </button>
                </MobileActions>
              </div>
            </div>
          </div>

          <RenameDialog
            open={showRenameDialog}
            onOpenChange={setShowRenameDialog}
            item={file}
            type="file"
            onSuccess={() => {}}
          />

          <ConfirmDialog
            open={showDeleteDialog}
            onOpenChange={setShowDeleteDialog}
            type="deleteFile"
            itemName={file.filename}
            onConfirm={handleConfirmDelete}
            isLoading={isLoading}
          />
        </div>
      </div>
    </>
  )
})