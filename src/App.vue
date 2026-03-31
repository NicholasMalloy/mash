<script setup lang="ts">
import {
  ArrowLeft,
  ExternalLink,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  buildCells,
  computeMashSteps,
  type MashCategoryDef,
  type MashCell,
  type MashStep,
} from '@/lib/mashEngine'

type Phase = 'intro' | 'number' | 'form' | 'play' | 'result'

const LIFEHACKER =
  'https://lifehacker.com/how-to-play-mash-1809951633'

const CATEGORY_META = [
  { id: 'partner', title: 'Life partner' },
  { id: 'kids', title: 'Number of kids' },
  { id: 'job', title: 'Job' },
  { id: 'salary', title: 'Salary' },
  { id: 'car', title: 'Car' },
  { id: 'home', title: 'Where you live' },
] as const

const HOME_DEFAULTS = ['Mansion', 'Apartment', 'Shack', 'House'] as const

function emptyForm(): Record<string, string[]> {
  return {
    partner: ['', '', '', ''],
    kids: ['', '', '', ''],
    job: ['', '', '', ''],
    salary: ['', '', '', ''],
    car: ['', '', '', ''],
    home: [...HOME_DEFAULTS],
  }
}

const phase = ref<Phase>('intro')
const dark = ref(false)
const magicNumber = ref<number | null>(null)

const form = ref(emptyForm())

const cells = ref<MashCell[]>([])
const steps = ref<MashStep[]>([])
const stepIndex = ref(0)
const highlightedId = ref<string | null>(null)
const eliminated = ref<Set<string>>(new Set())
const tickMs = 380
const strikePauseMs = 720

onMounted(() => {
  dark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
})

watch(dark, (v) => {
  document.documentElement.classList.toggle('dark', v)
})

const categoriesForEngine = computed((): MashCategoryDef[] =>
  CATEGORY_META.map((m) => ({
    id: m.id,
    title: m.title,
    options: form.value[m.id],
  }))
)

const totalSteps = computed(() => steps.value.length)

const progressValue = computed(() => {
  if (totalSteps.value === 0) return 0
  return Math.min(100, (stepIndex.value / totalSteps.value) * 100)
})

const outcome = computed(() => {
  const o: Record<string, string> = {}
  for (const c of cells.value) {
    if (!eliminated.value.has(c.id)) {
      o[c.categoryId] = c.label
    }
  }
  return o
})

function goNumber() {
  phase.value = 'number'
}

function pickNumber(n: number) {
  magicNumber.value = n
  phase.value = 'form'
}

function fillDemo() {
  const samples: Record<string, string[]> = {
    partner: ['Alex', 'Jordan', 'Sam', 'Riley'],
    kids: ['0', '2', '7', '12'],
    job: ['Astronaut', 'Chef', 'Engineer', 'Musician'],
    salary: ['$40k', '$120k', '$250k', '$1M'],
    car: ['Bus pass', 'Vintage wagon', 'EV', 'Scooter'],
    home: [...HOME_DEFAULTS],
  }
  form.value = { ...samples }
}

function validateForm(): boolean {
  for (const m of CATEGORY_META) {
    for (let i = 0; i < form.value[m.id].length; i++) {
      if (!form.value[m.id][i]?.trim()) return false
    }
  }
  return true
}

function startPlay() {
  if (!validateForm() || magicNumber.value == null) return
  cells.value = buildCells(categoriesForEngine.value)
  steps.value = computeMashSteps(cells.value, magicNumber.value)
  stepIndex.value = 0
  eliminated.value = new Set()
  highlightedId.value = null
  phase.value = 'play'
  runPlayback()
}

async function runPlayback() {
  const s = steps.value
  for (let i = 0; i < s.length; i++) {
    stepIndex.value = i
    const st = s[i]
    if (st.kind === 'count') {
      highlightedId.value = st.cellId
      await sleep(tickMs)
    } else {
      highlightedId.value = st.cellId
      await sleep(strikePauseMs * 0.35)
      eliminated.value = new Set([...eliminated.value, st.cellId])
      highlightedId.value = null
      await sleep(strikePauseMs * 0.65)
    }
  }
  highlightedId.value = null
  await sleep(400)
  phase.value = 'result'
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function restart() {
  phase.value = 'intro'
  magicNumber.value = null
  form.value = emptyForm()
  cells.value = []
  steps.value = []
  stepIndex.value = 0
  eliminated.value = new Set()
  highlightedId.value = null
}

function cellClass(id: string) {
  const base =
    'rounded-lg border px-3 py-2 text-sm transition-all duration-300 flex items-center justify-center text-center min-h-[2.75rem]'
  if (eliminated.value.has(id)) {
    return `${base} border-border bg-muted/40 text-muted-foreground line-through opacity-60 scale-[0.98]`
  }
  if (highlightedId.value === id) {
    return `${base} border-primary bg-primary/15 text-foreground shadow-md ring-2 ring-primary/40 scale-[1.02]`
  }
  return `${base} border-border bg-card shadow-sm`
}

const cellsByCategory = computed(() => {
  const m = new Map<string, MashCell[]>()
  for (const c of cells.value) {
    const arr = m.get(c.categoryId) ?? []
    arr.push(c)
    m.set(c.categoryId, arr)
  }
  return m
})
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-b from-background via-background to-muted/30"
  >
    <header
      class="border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-10"
    >
      <div
        class="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3"
      >
        <div class="flex items-center gap-2">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm"
          >
            M
          </div>
          <div>
            <p class="text-sm font-semibold leading-tight">Mash</p>
            <p class="text-xs text-muted-foreground">Fortune, one strike at a time</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="icon"
          class="shrink-0"
          type="button"
          :aria-label="dark ? 'Light mode' : 'Dark mode'"
          @click="dark = !dark"
        >
          <Sun v-if="dark" class="size-4" />
          <Moon v-else class="size-4" />
        </Button>
      </div>
    </header>

    <main class="mx-auto max-w-3xl px-4 py-10 pb-16">
      <section v-if="phase === 'intro'" class="space-y-6">
        <Card class="overflow-hidden border-border/80">
          <CardHeader>
            <CardTitle class="text-2xl">Play Mash</CardTitle>
            <CardDescription class="text-base leading-relaxed">
              Mash is a classic fortune-style game: you add a few silly options in
              each category, pick a “magic number,” then count and cross things
              out until one choice remains per category. Rules follow the usual
              playground version described
              <a
                :href="LIFEHACKER"
                target="_blank"
                rel="noopener noreferrer"
                class="font-medium text-primary underline-offset-4 hover:underline inline-flex items-center gap-1"
              >on Lifehacker <ExternalLink class="size-3.5" /></a>.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <Separator />
            <ul class="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>You’ll enter four options for each topic (plus classic MASH homes).</li>
              <li>Choose a magic number from 3–10.</li>
              <li>Watch the slow count—last option standing in each column wins.</li>
            </ul>
          </CardContent>
          <CardFooter class="justify-end gap-2">
            <Button type="button" size="lg" @click="goNumber">
              <Sparkles class="size-4" />
              Start
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section v-else-if="phase === 'number'" class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Magic number</CardTitle>
            <CardDescription>
              Pick a number from 3 to 10. That’s how many beats we count before
              crossing out an option (only among categories that still have more
              than one choice).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div class="flex flex-wrap gap-2">
              <Button
                v-for="n in 8"
                :key="n + 2"
                type="button"
                :variant="magicNumber === n + 2 ? 'default' : 'outline'"
                class="min-w-11"
                @click="pickNumber(n + 2)"
              >
                {{ n + 2 }}
              </Button>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              variant="outline"
              type="button"
              class="gap-2 border-border bg-card/50 shadow-sm hover:bg-accent"
              @click="phase = 'intro'"
            >
              <ArrowLeft class="size-4" />
              Back
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section v-else-if="phase === 'form'" class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Your options</CardTitle>
            <CardDescription>
              Add four answers per category. The last slot in each row is a
              great place for something ridiculous.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-8">
            <div
              v-for="meta in CATEGORY_META"
              :key="meta.id"
              class="space-y-3"
            >
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm font-semibold">{{ meta.title }}</h3>
                <Badge v-if="meta.id === 'home'" variant="secondary">
                  MASH
                </Badge>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div
                  v-for="(_, i) in form[meta.id]"
                  :key="`${meta.id}-${i}`"
                  class="space-y-1.5"
                >
                  <Label :for="`${meta.id}-${i}`" class="text-muted-foreground">
                    Option {{ i + 1 }}
                  </Label>
                  <Input
                    :id="`${meta.id}-${i}`"
                    v-model="form[meta.id][i]"
                    :readonly="meta.id === 'home'"
                    :class="meta.id === 'home' ? 'bg-muted/50' : ''"
                  />
                </div>
              </div>
              <Separator v-if="meta.id !== 'home'" />
            </div>
          </CardContent>
          <CardFooter class="flex flex-wrap justify-between gap-2">
            <Button
              variant="outline"
              type="button"
              class="gap-2 border-border bg-card/50 shadow-sm hover:bg-accent"
              @click="phase = 'number'"
            >
              <ArrowLeft class="size-4" />
              Back
            </Button>
            <div class="flex flex-wrap gap-2">
              <Button variant="secondary" type="button" @click="fillDemo">
                Fill demo
              </Button>
              <Button type="button" :disabled="!validateForm()" @click="startPlay">
                Begin countdown
              </Button>
            </div>
          </CardFooter>
        </Card>
      </section>

      <section v-else-if="phase === 'play'" class="space-y-6">
        <Card>
          <CardHeader>
            <div class="flex flex-wrap items-end justify-between gap-4">
              <div>
                <CardTitle>Cross-outs</CardTitle>
                <CardDescription>
                  Magic number:
                  <span class="font-medium text-foreground">{{
                    magicNumber
                  }}</span>
                </CardDescription>
              </div>
              <Badge variant="outline">{{ stepIndex }} / {{ totalSteps }}</Badge>
            </div>
            <Progress class="mt-4 h-2" :model-value="progressValue" :max="100" />
          </CardHeader>
          <CardContent class="space-y-8">
            <div
              v-for="meta in CATEGORY_META"
              :key="meta.id"
              class="space-y-2"
            >
              <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {{ meta.title }}
              </p>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div
                  v-for="cell in cellsByCategory.get(meta.id) ?? []"
                  :key="cell.id"
                  :class="cellClass(cell.id)"
                >
                  {{ cell.label }}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section v-else class="space-y-6">
        <Card class="border-primary/20 bg-gradient-to-br from-card to-muted/20">
          <CardHeader>
            <CardTitle class="text-2xl">Your fortune</CardTitle>
            <CardDescription>Here’s what Mash decided.</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <ul class="space-y-3 text-sm">
              <li
                v-for="meta in CATEGORY_META"
                :key="meta.id"
                class="flex flex-col gap-0.5 rounded-lg border border-border/80 bg-background/60 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <span class="text-muted-foreground">{{ meta.title }}</span>
                <span class="text-base font-semibold">{{
                  outcome[meta.id] ?? '—'
                }}</span>
              </li>
            </ul>
          </CardContent>
          <CardFooter class="justify-end">
            <Button type="button" @click="restart">Play again</Button>
          </CardFooter>
        </Card>
      </section>
    </main>
  </div>
</template>
