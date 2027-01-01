'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
import { useInteraction } from '@/hooks/useInteraction'
import {
  MoreHorizontal,
  Edit3,
  Trash2,
  Folder,
  FolderOpen,
  Loader2,
  Share2,
  Info,
  CheckCircle2
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { firestoreService } from '@/services/firestoreService'
import { storageService } from '@/services/storageService'
import { useNotification } from '@/components/providers/NotificationProvider'
import { MobileActions } from '@/components/mobile/MobileActions'

/**
 * @typedef {Object} FolderData
 * @property {string} id
 * @property {string} name
 * @property {any} [createdAt]
 */

/**
 * @param {{ folder: FolderData, onOpen: (folder: FolderData) => void }} props
 */
export const FolderCard = React.memo(function FolderCard({ 
  folder, 
  onOpen,
  isSelected = false,
  onSelect,
  selectionMode = false 
}) {
  const [isHovered, setIsHovered] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showRenameDialog, setShowRenameDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteDialogType, setDeleteDialogType] = useState('deleteFolder')
  const { showSuccess, showError } = useNotification()

  // Unified interaction: double-click (desktop) / double-tap (mobile) to open
  const { handlers } = useInteraction({
    onOpen: () => onOpen(folder),
    onSelect: (e) => {
      if (e?.defaultPrevented) return
      if (onSelect) onSelect(e)
    },
    selectionMode,
    disabled: isLoading,
  })

  const handleCheckboxClick = React.useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    if (onSelect) onSelect(e)
  }, [onSelect])

  const showCheckbox = selectionMode || isSelected

  const handleRename = () => setShowRenameDialog(true)

  const handleDelete = () => {
    setDeleteDialogType('deleteFolder')
    setShowDeleteDialog(true)
  }

  const handleConfirmDelete = async () => {
    setIsLoading(true)

    try {
      const [filesSnapshot, foldersSnapshot] = await Promise.all([
        firestoreService.getFiles(folder.id),
        firestoreService.getFolders(folder.id)
      ])

      if (!filesSnapshot.empty || !foldersSnapshot.empty) {
        setShowDeleteDialog(false)
        setDeleteDialogType('deleteFolderWithContents')
        setIsLoading(false)

        setTimeout(() => {
          setShowDeleteDialog(true)
        }, 100)
        return
      }

      await performDeleteFolder(filesSnapshot, foldersSnapshot)
    } catch (error) {
      console.error('Error deleting folder:', error)
      showError('Failed to delete folder. Please try again.')
      try {
        await performDeleteFolder()
      } catch (error) {
        console.error('Error deleting folder:', error)
        showError('Failed to delete folder. Please try again.')
        setIsLoading(false)
      }
    }
  }

  const performDeleteFolder = async () => {
    try {
      // Soft Delete the folder ONLY.
      // Contents remain "in" the folder (linked by parentId) but are hidden since the parent is in trash.
      // This allows full restoration.

      await firestoreService.softDeleteFolder(folder.id)
      setShowDeleteDialog(false)
      showSuccess(
        'Folder Trashed',
        `"${folder.name}" moved to recycle bin`
      )
    } catch (error) {
      console.error('Error deleting folder:', error)
      showError('Failed to delete folder.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleConfirmDeleteWithContents = async () => {
    setIsLoading(true)
    try {
      const [filesSnapshot, foldersSnapshot] = await Promise.all([
        firestoreService.getFiles(folder.id),
        firestoreService.getFolders(folder.id)
      ])

      await performDeleteFolder(filesSnapshot, foldersSnapshot)
    } catch (error) {
      console.error('Error deleting folder with contents:', error)
      showError('Failed to delete folder. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.16 }}
      className="h-full"
    >
      <div
        className={`gpd-item-card group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border p-3.5 transition-all duration-100 active:scale-[0.985] cursor-pointer select-none ${
          isSelected
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]'
        }`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        {...handlers}
        tabIndex={0}
        role="button"
        aria-label={`Open folder ${folder.name}`}
      >
        {/* Top Row: Compact Icon + Inline Checkbox + Menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg)] transition-colors group-hover:border-[var(--border-strong)]">
              {isHovered ? (
                <FolderOpen className="h-4 w-4" />
              ) : (
                <Folder className="h-4 w-4" />
              )}
            </div>

            {showCheckbox ? (
              <button
                type="button"
                onClick={handleCheckboxClick}
                aria-label={isSelected ? 'Deselect' : 'Select'}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-elevated)]'
                }`}
              >
                {isSelected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              </button>
            ) : null}
          </div>

          {/* Desktop dropdown */}
          <div className="hidden md:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="More actions"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--fg-subtle)] opacity-0 transition-all hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100 cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MoreHorizontal className="h-4 w-4" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="z-[100] w-44 rounded-xl border border-zinc-200/90 bg-white p-1.5 text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-[#18181b] dark:text-zinc-100"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={handleRename} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                  <Edit3 className="h-3.5 w-3.5" /> Rename
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {}} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                  <Share2 className="h-3.5 w-3.5" /> Share
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-zinc-200/80 dark:bg-zinc-800" />
                <DropdownMenuItem onClick={() => {}} className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs focus:bg-zinc-100 dark:focus:bg-zinc-800">
                  <Info className="h-3.5 w-3.5" /> Details
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-zinc-200/80 dark:bg-zinc-800" />
                <DropdownMenuItem
                  onClick={handleDelete}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-1.5 text-xs text-red-600 dark:text-red-400 focus:bg-red-50 focus:text-red-600 dark:focus:bg-red-950/30"
                  disabled={isLoading}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile action sheet */}
          <div className="block md:hidden">
            <MobileActions
              file={{ filename: folder.name, downloadURL: '', contentType: 'folder' }}
              onDelete={handleDelete}
              onRename={handleRename}
            >
              <button
                type="button"
                aria-label="More actions"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] md:h-7 md:w-7 cursor-pointer"
                onClick={(e) => e.stopPropagation()}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MoreHorizontal className="h-4 w-4" />
                )}
              </button>
            </MobileActions>
          </div>
        </div>

        {/* Bottom Row: Crisp Name + Tabular Meta */}
        <div className="mt-auto space-y-1 pt-3">
          <h3
            className="truncate text-[13px] font-semibold leading-tight text-[var(--fg)]"
            title={folder.name}
          >
            {folder.name}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--fg-subtle)]">
            <span>Folder</span>
            <span className="opacity-40">·</span>
            <span className="truncate">
              {folder.createdAt && formatDistanceToNow(folder.createdAt.toDate(), { addSuffix: true })}
            </span>
          </div>
        </div>

        <RenameDialog
          open={showRenameDialog}
          onOpenChange={setShowRenameDialog}
          item={folder}
          type="folder"
          onSuccess={() => {}}
        />

        <ConfirmDialog
          open={showDeleteDialog}
          onOpenChange={(open) => {
            setShowDeleteDialog(open)
            if (!open) setIsLoading(false)
          }}
          type={deleteDialogType}
          itemName={folder.name}
          onConfirm={deleteDialogType === 'deleteFolderWithContents' ? handleConfirmDeleteWithContents : handleConfirmDelete}
          isLoading={isLoading}
        />
      </div>
    </motion.div>
  )
})

