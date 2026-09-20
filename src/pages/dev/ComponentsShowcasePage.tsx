import { useEffect, useState } from 'react'
import { Eye, Search } from 'lucide-react'
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FileInput,
  Input,
  Modal,
  Note,
  Pagination,
  PasswordInput,
  RadioGroup,
  SearchableSelect,
  Select,
  Skeleton,
  SkeletonText,
  Spinner,
  Stepper,
  Textarea,
  Tooltip,
  notify,
} from '@/shared/components/ui'
import { AppLogo } from '@/shared/components/AppLogo'
import { usePage } from '@/shared/hooks/usePage'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'

const searchableOptions = [
  { value: 'alice', label: 'Alice Martin' },
  { value: 'bruno', label: 'Bruno Silva' },
  { value: 'carla', label: 'Carla Mendes' },
  { value: 'diego', label: 'Diego Ferreira' },
  { value: 'elena', label: 'Elena Rossi' },
  { value: 'franco', label: 'Franco Bianchi' },
].map((option) => ({ ...option }))

interface DemoCandidate {
  id: number
  name: string
  email: string
  status: 'Activo' | 'Pendiente' | 'Cerrado'
  votes: number
}

const DEMO_CANDIDATES: DemoCandidate[] = Array.from({ length: 87 }, (_, i) => ({
  id: i + 1,
  name: `Candidato ${i + 1}`,
  email: `candidato${i + 1}@votium.app`,
  status: i % 3 === 0 ? 'Activo' : i % 3 === 1 ? 'Pendiente' : 'Cerrado',
  votes: 1200 - i * 7,
}))

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-neutral-200 pb-2 text-lg font-semibold text-neutral-900">
        {title}
      </h2>
      {children}
    </section>
  )
}

function DemoCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-neutral-200 bg-white p-5">
      {children}
    </div>
  )
}

export default function ComponentsShowcasePage() {
  usePage('Component showcase')

  const [toastMessage, setToastMessage] = useState('Hello from Sonner')
  const [toastDescription, setToastDescription] = useState('')
  const [inputValue, setInputValue] = useState('')
  const [passwordValue, setPasswordValue] = useState('')
  const [textareaValue, setTextareaValue] = useState('')
  const [selectValue, setSelectValue] = useState('')
  const [searchableValue, setSearchableValue] = useState<string | null>(null)
  const [checkboxChecked, setCheckboxChecked] = useState(false)
  const [checkboxIndeterminate, setCheckboxIndeterminate] = useState(true)
  const [radioValue, setRadioValue] = useState<string | null>(null)
  const [alertVisible, setAlertVisible] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmed, setConfirmed] = useState<string | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [tablePage, setTablePage] = useState(1)
  const [tablePageSize, setTablePageSize] = useState(10)
  const [tableName, setTableName] = useState('')
  const [tableStatus, setTableStatus] = useState('')
  const [tableSelected, setTableSelected] = useState<(string | number)[]>([])
  const [tableRows, setTableRows] = useState<DemoCandidate[]>([])
  const [tableLoading, setTableLoading] = useState(true)
  const [tableError, setTableError] = useState<string | null>(null)
  const [tableTotal, setTableTotal] = useState(0)

  useEffect(() => {
    const nameQuery = tableName.trim().toLowerCase()
    const filtered = DEMO_CANDIDATES.filter(
      (candidate) =>
        (nameQuery === '' ||
          candidate.name.toLowerCase().includes(nameQuery) ||
          candidate.email.toLowerCase().includes(nameQuery)) &&
        (tableStatus === '' || candidate.status === tableStatus),
    )
    const timer = setTimeout(() => {
      const start = (tablePage - 1) * tablePageSize
      setTableTotal(filtered.length)
      setTableRows(filtered.slice(start, start + tablePageSize))
      setTableLoading(false)
    }, 500)
    return () => clearTimeout(timer)
  }, [tablePage, tablePageSize, tableName, tableStatus])

  const changeTablePage = (page: number) => {
    setTableLoading(true)
    setTablePage(page)
  }

  const changeTablePageSize = (pageSize: number) => {
    setTableLoading(true)
    setTablePageSize(pageSize)
    setTablePage(1)
  }

  const changeTableName = (value: string) => {
    setTableLoading(true)
    setTableName(value)
    setTablePage(1)
  }

  const changeTableStatus = (value: string) => {
    setTableLoading(true)
    setTableStatus(value)
    setTablePage(1)
  }

  const runAsyncConfirm = () => {
    setConfirmLoading(true)
    setTimeout(() => {
      setConfirmed('Action confirmed')
      setConfirmOpen(false)
      setConfirmLoading(false)
    }, 1200)
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <AppLogo />
          <nav className="flex items-center gap-4 text-sm text-neutral-600">
            <Link
              to={ROUTES.public.electorLogin}
              className="hover:text-primary-500"
            >
              Elector login
            </Link>
            <Link
              to={ROUTES.public.managementLogin}
              className="hover:text-primary-500"
            >
              Management login
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl space-y-10 px-6 py-10"
      >
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">
            Reusable UI Component Showcase
          </h1>
          <p className="mt-2 text-neutral-600">
            Live demo of every base component from{' '}
            <code className="rounded bg-neutral-100 px-1.5">
              @/shared/components/ui
            </code>
            . No authentication required.
          </p>
        </div>

        <Section title="Buttons">
          <DemoCard>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button isLoading>Loading</Button>
            <Button disabled>Disabled</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button
              variant="primary"
              onClick={() => notify.success('Button clicked')}
            >
              Notify
            </Button>
          </DemoCard>
        </Section>

        <Section title="Badges">
          <DemoCard>
            <Badge variant="neutral">Neutral</Badge>
            <Badge variant="primary">Primary</Badge>
            <Badge variant="accent">Accent</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="error">Error</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="success" dot>
              With dot
            </Badge>
            <Badge variant="warning" size="sm">
              Small
            </Badge>
          </DemoCard>
        </Section>

        <Section title="Alerts and Notes">
          <DemoCard>
            <div className="flex w-full flex-col gap-3">
              <Alert variant="info" title="Information">
                This is an informational alert.
              </Alert>
              <Alert variant="success" title="Success">
                The operation completed successfully.
              </Alert>
              <Alert variant="warning" title="Warning">
                Pending approval is required before publishing.
              </Alert>
              {alertVisible ? (
                <Alert
                  variant="error"
                  title="Error"
                  onDismiss={() => setAlertVisible(false)}
                >
                  Something went wrong. Dismiss me.
                </Alert>
              ) : (
                <Button
                  onClick={() => setAlertVisible(true)}
                  variant="secondary"
                >
                  Show dismissible alert again
                </Button>
              )}
              <Note>This is a non-critical informational note.</Note>
              <Note variant="warning">A gentle warning note.</Note>
            </div>
          </DemoCard>
        </Section>

        <Section title="Accordion">
          <DemoCard>
            <div className="w-full">
              <Accordion
                type="single"
                items={[
                  {
                    id: 'accordion-1',
                    headingLevel: 'h3',
                    header: (
                      <span className="flex-1 p-3 text-sm font-medium text-neutral-900">
                        ¿Qué es Votium?
                      </span>
                    ),
                    panel: (
                      <p className="px-3 pb-3 text-sm text-neutral-600">
                        Votium es la plataforma de votación en línea. Aquí
                        podrás consultar tus elecciones y emitir tu voto.
                      </p>
                    ),
                  },
                  {
                    id: 'accordion-2',
                    headingLevel: 'h3',
                    header: (
                      <span className="flex-1 p-3 text-sm font-medium text-neutral-900">
                        ¿Puedo cambiar mi voto?
                      </span>
                    ),
                    panel: (
                      <p className="px-3 pb-3 text-sm text-neutral-600">
                        No. Una vez confirmado, tu voto no se puede modificar.
                        Revisa bien tu selección antes de aceptar.
                      </p>
                    ),
                  },
                ]}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Stepper">
          <DemoCard>
            <div className="w-full">
              <Stepper
                idPrefix="showcase-stepper"
                items={[
                  {
                    id: 'stepper-1',
                    title: 'Ingresa al portal',
                    content: <p>Inicia sesión con tus credenciales.</p>,
                  },
                  {
                    id: 'stepper-2',
                    title: 'Elige una elección',
                    content: (
                      <p>Selecciona la elección activa de tu interés.</p>
                    ),
                  },
                  {
                    id: 'stepper-3',
                    title: 'Confirma tu voto',
                    content: <p>Revisa el resumen y confirma tu selección.</p>,
                  },
                ]}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Loading and Content States">
          <DemoCard>
            <div className="flex w-full flex-wrap items-center gap-x-8 gap-y-4">
              <span className="flex items-center gap-2.5 text-sm text-neutral-600">
                <Spinner size="sm" className="text-primary-500" /> Small
              </span>
              <span className="flex items-center gap-2.5 text-sm text-neutral-600">
                <Spinner className="text-primary-500" /> Default
              </span>
              <span className="flex items-center gap-2.5 text-sm text-neutral-600">
                <Spinner size="lg" className="text-primary-500" /> Large
              </span>
            </div>
          </DemoCard>
          <DemoCard>
            <div className="w-full space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton variant="circle" width={40} height={40} />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" height={14} className="w-1/2" />
                  <Skeleton variant="text" height={12} className="w-1/3" />
                </div>
                <div className="flex gap-2">
                  <Skeleton variant="rect" width={64} height={32} />
                  <Skeleton variant="rect" width={64} height={32} />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton variant="circle" width={40} height={40} />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" height={14} className="w-2/3" />
                  <Skeleton variant="text" height={12} className="w-1/2" />
                </div>
                <div className="flex gap-2">
                  <Skeleton variant="rect" width={64} height={32} />
                  <Skeleton variant="rect" width={64} height={32} />
                </div>
              </div>
              <div className="rounded-md border border-neutral-200 p-4">
                <SkeletonText lines={3} />
              </div>
            </div>
          </DemoCard>
          <DemoCard>
            <div className="w-full">
              <EmptyState
                title="No elections found"
                description="There are no elections matching your current filters. Try adjusting your search or create a new one to get started."
                action={<Button>Create election</Button>}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Text Inputs">
          <DemoCard>
            <div className="grid w-full gap-5 sm:grid-cols-2">
              <Input
                id="demo-standard"
                label="Standard input"
                placeholder="Type something..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <Input
                id="demo-email"
                type="email"
                label="Email"
                helper="We will never share your email."
                placeholder="you@example.com"
              />
              <Input
                id="demo-error"
                label="With error"
                error="This field is required and must be at least 3 characters."
                defaultValue="ab"
              />
              <Input
                id="demo-disabled"
                label="Disabled"
                disabled
                defaultValue="Cannot edit"
              />
              <Input
                id="demo-readonly"
                label="Read only"
                readOnly
                value="read-only value"
              />
              <Input
                id="demo-lead"
                label="With leading icon"
                leadingIcon={<Search />}
                placeholder="Search..."
              />
              <PasswordInput
                id="demo-password"
                label="Password"
                required
                placeholder="••••••••"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Textarea">
          <DemoCard>
            <div className="w-full">
              <Textarea
                id="demo-textarea"
                label="Description"
                helper="Provide a short description (2-3 sentences)."
                placeholder="Write something..."
                value={textareaValue}
                onChange={(e) => setTextareaValue(e.target.value)}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Selects">
          <DemoCard>
            <div className="grid w-full gap-5 sm:grid-cols-2">
              <Select
                id="demo-select"
                label="Choose an option"
                placeholder="Select..."
                value={selectValue}
                onChange={(e) => setSelectValue(e.target.value)}
                options={[
                  { value: '1', label: 'Option one' },
                  { value: '2', label: 'Option two' },
                  { value: '3', label: 'Option three' },
                ]}
              />
              <Select
                id="demo-select-error"
                label="With error"
                error="Please choose a valid option."
                placeholder="Select..."
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Searchable Select">
          <DemoCard>
            <div className="grid w-full gap-5 sm:grid-cols-2">
              <SearchableSelect
                label="Search a person"
                placeholder="Search by name..."
                helper="Type to filter the list using the keyboard."
                options={searchableOptions}
                value={searchableValue}
                onValueChange={setSearchableValue}
              />
              <SearchableSelect
                label="Loading state"
                loading
                placeholder="Loading options..."
                options={[]}
                value={null}
                onValueChange={() => {}}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Checkboxes">
          <DemoCard>
            <div className="flex w-full flex-col gap-1">
              <Checkbox
                id="demo-checkbox"
                label="I agree to the terms"
                checked={checkboxChecked}
                onChange={(e) => {
                  setCheckboxChecked(e.target.checked)
                  setCheckboxIndeterminate(false)
                }}
              />
              <Checkbox
                id="demo-checkbox-indeterminate"
                label="Indeterminate state"
                indeterminate={checkboxIndeterminate}
                onChange={() => setCheckboxIndeterminate(false)}
              />
              <Checkbox id="demo-checkbox-disabled" label="Disabled" disabled />
            </div>
          </DemoCard>
        </Section>

        <Section title="Radio Group">
          <DemoCard>
            <div className="w-full">
              <RadioGroup
                label="Select your voting method"
                value={radioValue}
                onValueChange={setRadioValue}
                options={[
                  { value: 'in-person', label: 'In person' },
                  { value: 'mail', label: 'By mail' },
                  { value: 'online', label: 'Online' },
                ]}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="File Input">
          <DemoCard>
            <div className="w-full">
              <FileInput
                id="demo-file"
                label="Upload supporting document"
                helper="PDF or image, max 5 MB."
                accept=".pdf,.png,.jpg,.jpeg"
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Tooltip">
          <DemoCard>
            <Tooltip label="This is a helpful tooltip" side="top">
              <Button variant="secondary">Hover or focus me</Button>
            </Tooltip>
            <Tooltip label="Detailed explanation below" side="bottom">
              <Button variant="ghost">Bottom tooltip</Button>
            </Tooltip>
          </DemoCard>
        </Section>

        <Section title="Toasts (Sonner)">
          <DemoCard>
            <div className="flex flex-wrap items-end gap-4">
              <Button
                onClick={() =>
                  notify.success(toastMessage, toastDescription || undefined)
                }
              >
                Success
              </Button>
              <Button
                onClick={() =>
                  notify.error('Operation failed', 'Check your connection.')
                }
              >
                Error
              </Button>
              <Button
                onClick={() =>
                  notify.warning(
                    'Please review',
                    'Changes are pending approval.',
                  )
                }
              >
                Warning
              </Button>
              <Button
                onClick={() =>
                  notify.info('Did you know?', 'Sonner powers these toasts.')
                }
              >
                Info
              </Button>
            </div>
            <div className="mt-4 flex w-full gap-4">
              <Input
                id="demo-toast-message"
                label="Toast message"
                value={toastMessage}
                onChange={(e) => setToastMessage(e.target.value)}
              />
              <Input
                id="demo-toast-description"
                label="Description (optional)"
                value={toastDescription}
                onChange={(e) => setToastDescription(e.target.value)}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="Modal">
          <DemoCard>
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Modal
              open={modalOpen}
              onOpenChange={setModalOpen}
              title="Sample modal"
              description="This modal demonstrates the accessible dialog behavior."
              size="md"
              footer={
                <>
                  <Button
                    variant="secondary"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={() => setModalOpen(false)}>OK</Button>
                </>
              }
            >
              <div className="space-y-3 text-sm text-neutral-600">
                <p>
                  The modal traps focus, supports Escape to close, and restores
                  focus to the trigger on close.
                </p>
                <Input
                  id="demo-modal-input"
                  label="Reason"
                  placeholder="Optional"
                />
              </div>
            </Modal>
          </DemoCard>
        </Section>

        <Section title="Confirmation Dialog">
          <DemoCard>
            <div className="flex flex-col gap-2">
              <Button
                variant="destructive"
                onClick={() => setConfirmOpen(true)}
              >
                Delete election
              </Button>
              {confirmed && <Note variant="success">{confirmed}</Note>}
            </div>
            <ConfirmDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title="Delete election?"
              description="Are you sure you want to delete this election? This action is irreversible and cannot be undone."
              destructive
              confirmLabel="Yes, delete"
              cancelLabel="Cancel"
              isLoading={confirmLoading}
              onConfirm={runAsyncConfirm}
            />
          </DemoCard>
        </Section>

        <Section title="Pagination">
          <DemoCard>
            <div className="w-full">
              <Pagination
                currentPage={currentPage}
                totalPages={12}
                onPageChange={setCurrentPage}
              />
            </div>
          </DemoCard>
        </Section>

        <Section title="DataTable">
          <div className="w-full">
            <DataTable<DemoCandidate>
              columns={[
                {
                  id: 'name',
                  header: 'Candidato',
                  cell: (candidate) => (
                    <span className="font-medium text-neutral-900">
                      {candidate.name}
                    </span>
                  ),
                },
                { id: 'email', header: 'Correo' },
                {
                  id: 'status',
                  header: 'Estado',
                  cell: (candidate) => (
                    <Badge
                      variant={
                        candidate.status === 'Activo'
                          ? 'success'
                          : candidate.status === 'Pendiente'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {candidate.status}
                    </Badge>
                  ),
                },
                { id: 'votes', header: 'Votos', numeric: true },
                {
                  id: 'actions',
                  header: 'Acciones',
                  align: 'end',
                  cell: (candidate) => (
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      aria-label={`Ver ${candidate.name}`}
                      icon={<Eye className="h-4 w-4" />}
                      onClick={() => notify.info(`Viendo ${candidate.name}`)}
                    />
                  ),
                },
              ]}
              rows={tableRows}
              total={tableTotal}
              page={tablePage}
              pageSize={tablePageSize}
              onPageChange={changeTablePage}
              onPageSizeChange={changeTablePageSize}
              // pageSizeOptions={[10, 25, 50]}
              rowKey={(candidate) => candidate.id}
              isLoading={tableLoading}
              error={tableError}
              onRetry={() => setTableError(null)}
              itemLabel="candidatos"
              filters={[
                {
                  id: 'name',
                  label: 'Buscar',
                  type: 'search',
                  value: tableName,
                  onChange: changeTableName,
                  placeholder: 'Buscar por nombre o correo…',
                },
                {
                  id: 'status',
                  label: 'Estado',
                  type: 'select',
                  value: tableStatus,
                  onChange: changeTableStatus,
                  placeholder: 'Todos los estados',
                  options: [
                    { value: 'Activo', label: 'Activo' },
                    { value: 'Pendiente', label: 'Pendiente' },
                    { value: 'Cerrado', label: 'Cerrado' },
                  ],
                },
              ]}
              toolbarActions={
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setTableError(
                        'El servidor tardó demasiado en responder. Inténtalo de nuevo en un momento.',
                      )
                    }
                  >
                    Simular error
                  </Button>
                  <Button
                    size="sm"
                    disabled={tableSelected.length === 0}
                    onClick={() =>
                      notify.success(
                        `${tableSelected.length} candidato(s) seleccionado(s)`,
                      )
                    }
                  >
                    Exportar seleccionados
                  </Button>
                </>
              }
              selection={{
                selectedKeys: tableSelected,
                onSelectionChange: setTableSelected,
              }}
              empty={{
                title: 'No se encontraron candidatos',
                description:
                  'Ningún candidato coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
                action: (
                  <Button
                    size="sm"
                    onClick={() => {
                      setTableName('')
                      setTableStatus('')
                      setTablePage(1)
                    }}
                  >
                    Limpiar filtros
                  </Button>
                ),
              }}
            />
          </div>
        </Section>
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-6 text-sm text-neutral-600">
          Votium — reusable UI component foundation
        </div>
      </footer>
    </div>
  )
}
