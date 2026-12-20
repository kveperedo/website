import { ArrowLeftIcon, ArrowUpRightIcon, CopyIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { AppContainer } from "@/components/app-container";
import { Badge } from "@/components/ui/badge";
import { Button, TanstackLinkButton } from "@/components/ui/button";
import { Card, CardGroup } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import {
    DialogTrigger,
    Dialog,
    DialogTitle,
    DialogDescription,
    DialogHeader,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/(public)/design-system")({
    head: () => ({ meta: [{ title: "Design system · Kevin Von Erich Peredo" }] }),
    component: DesignSystem,
});

const sections = {
    palette: "Palette",
    scales: "Tonal scales",
    roles: "Color roles",
    type: "Typography",
    spacing: "Spacing",
    radius: "Radius",
    treatments: "Treatments",
    motion: "Motion",
    components: "Components",
};

const palette = {
    background: "Ink",
    card: "Graphite",
    foreground: "Snow",
    highlight: "Purple",
    mint: "Mint",
    rose: "Rose",
    amber: "Amber",
};

const blackScale = [
    [1000, "Overlays"],
    [950, "Page"],
    [900, "Cards"],
    [850, "Elevated surfaces"],
    [800, "Controls"],
    [750, "Hover"],
    [700, "Borders"],
    [600, "Strong borders"],
    [500, "Disabled text"],
    [400, "Secondary text"],
    [200, "Body text"],
    [50, "Headings"],
] as const;

const roles = {
    Surfaces: ["background", "card", "popover", "muted"],
    Text: ["foreground", "body-text", "muted-foreground", "card-foreground", "popover-foreground"],
    Actions: ["primary", "primary-foreground", "secondary", "secondary-foreground"],
    Details: ["border", "border-strong", "input", "ring", "destructive", "warning"],
};

async function copy(value: string) {
    try {
        await navigator.clipboard.writeText(value);
        toast.success(`Copied ${value}`);
    } catch {
        toast.error(`Couldn’t copy. Select manually: ${value}`);
    }
}

type SwatchProps = {
    token: string;
    label: ReactNode;
};

function Swatch({ token, label }: SwatchProps) {
    return (
        <Button
            variant="ghost"
            className="h-auto flex-col items-stretch gap-2 border-border p-2 text-left"
            onPress={({ target }) =>
                copy(getComputedStyle(target).getPropertyValue(`--${token}`).trim())
            }
        >
            <span className="h-16 border" style={{ backgroundColor: `var(--${token})` }} />
            <span className="flex items-center justify-between gap-1">
                {label}
                <CopyIcon className="text-muted-foreground" />
            </span>
        </Button>
    );
}

const scales = [
    {
        name: "Black",
        tones: blackScale.map(([step, usage]) => ({
            label: String(step),
            description: `Black ${step} · ${usage}`,
            color: `var(--black-${step})`,
        })),
    },
    ...(["highlight", "mint", "amber"] as const).map((token) => ({
        name: palette[token],
        tones: Array.from({ length: 10 }, (_, index) => {
            const strength = (index + 1) * 10;
            return {
                label: `${strength}%`,
                description: `${palette[token]} ${strength}%`,
                color: `color-mix(in srgb, var(--${token}) ${strength}%, var(--background))`,
            };
        }),
    })),
];

type SectionProps = {
    id: keyof typeof sections;
    children: ReactNode;
};

function Section({ id, children }: SectionProps) {
    return (
        <section id={id} className="scroll-mt-6 space-y-5 border-t py-10">
            <h2 className="text-2xl font-medium tracking-tight">{sections[id]}</h2>
            {children}
        </section>
    );
}

function DesignSystem() {
    const [date, setDate] = useState<Date>();
    const [sample, setSample] = useState("");
    const [action, setAction] = useState("");

    return (
        <AppContainer.Root>
            <div className="relative mx-auto max-w-6xl px-5 pb-20 sm:px-10">
                <header className="border-b py-5">
                    <TanstackLinkButton to="/" variant="ghost">
                        <ArrowLeftIcon /> Kevin Von Erich Peredo
                    </TanstackLinkButton>
                </header>
                <AppContainer.Main>
                    <div className="py-14">
                        <p className="mb-4 text-xs font-medium tracking-[.18em] text-mint uppercase">
                            Interface reference
                        </p>
                        <h1 className="text-5xl font-semibold tracking-tighter sm:text-7xl">
                            Design system<span className="text-primary">.</span>
                        </h1>
                    </div>
                    <div className="grid items-start gap-8 lg:grid-cols-[12rem_1fr]">
                        <nav
                            aria-label="Design system sections"
                            className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:sticky lg:top-6 lg:grid-cols-1"
                        >
                            {Object.entries(sections).map(([id, title], index) => (
                                <TanstackLinkButton
                                    key={id}
                                    to="/design-system"
                                    hash={id}
                                    variant="ghost"
                                    className="justify-start gap-3 text-sm"
                                >
                                    <span className="font-mono text-xs text-mint">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    {title}
                                </TanstackLinkButton>
                            ))}
                        </nav>
                        <div className="min-w-0">
                            <Section id="palette">
                                <p className="text-sm text-muted-foreground">
                                    Select a swatch to copy its CSS color value.
                                </p>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {Object.entries(palette).map(([token, name]) => (
                                        <Swatch key={token} token={token} label={name} />
                                    ))}
                                </div>
                            </Section>
                            <Section id="scales">
                                <p className="text-sm text-muted-foreground">
                                    Select a tone to copy its color. Percentages show accent
                                    strength against the page background.
                                </p>
                                {scales.map(({ name, tones }) => (
                                    <div key={name}>
                                        <h3 className="mb-2 text-sm">{name}</h3>
                                        <div className="grid auto-cols-fr grid-flow-col">
                                            {tones.map(({ label, description, color }) => (
                                                <Button
                                                    key={label}
                                                    variant="ghost"
                                                    aria-label={description}
                                                    className="h-auto min-w-0 flex-col gap-2 border-0 p-0 font-mono text-xxs text-muted-foreground focus-visible:z-10 sm:text-xs"
                                                    onPress={({ target }) =>
                                                        copy(
                                                            getComputedStyle(target)
                                                                .getPropertyValue("--tone")
                                                                .trim(),
                                                        )
                                                    }
                                                    style={
                                                        { "--tone": color } as React.CSSProperties
                                                    }
                                                >
                                                    <span
                                                        title={description}
                                                        className="h-12 w-full bg-(--tone)"
                                                    />
                                                    {label}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </Section>
                            <Section id="roles">
                                <p className="text-sm text-muted-foreground">
                                    Copy a variable to reuse it. The dark theme uses purple for
                                    primary actions and focus rings.
                                </p>
                                <div className="grid gap-6 sm:grid-cols-2">
                                    {Object.entries(roles).map(([group, tokens]) => (
                                        <div key={group}>
                                            <h3 className="mb-2 text-sm text-mint">{group}</h3>
                                            {tokens.map((token) => (
                                                <Button
                                                    key={token}
                                                    variant="ghost"
                                                    className="h-10 w-full justify-start gap-3 border-b-border"
                                                    onPress={() => copy(`var(--${token})`)}
                                                >
                                                    <span
                                                        className="size-5 border"
                                                        style={{
                                                            backgroundColor: `var(--${token})`,
                                                        }}
                                                    />
                                                    {token}
                                                    <CopyIcon className="ml-auto text-muted-foreground" />
                                                </Button>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            <Section id="type">
                                <Input
                                    aria-label="Typography sample"
                                    placeholder="Type to preview both fonts"
                                    value={sample}
                                    onChange={(event) => setSample(event.target.value)}
                                />
                                <p className="text-sm text-mint">Onest · Headings and body</p>
                                <p className="text-4xl font-semibold tracking-tight sm:text-6xl">
                                    {sample || "Kevin Von Erich Peredo"}
                                </p>
                                <p className="text-lg leading-relaxed text-muted-foreground">
                                    {sample ||
                                        "I build web apps and tools for work and everyday life."}
                                </p>
                                <p className="text-sm text-mint">Geist Mono · Numbers and code</p>
                                <p className="font-mono text-2xl">
                                    {sample || "0123456789 · 12:45 · ₱1,280.00"}
                                </p>
                            </Section>
                            <Section id="spacing">
                                {[4, 8, 12, 16, 24, 32, 48, 64, 96].map((size) => (
                                    <div
                                        key={size}
                                        className="flex items-center gap-4 font-mono text-xs"
                                    >
                                        <span className="w-16">{size}px</span>
                                        <span className="h-3 bg-mint" style={{ width: size }} />
                                        <span className="text-muted-foreground">
                                            gap-{size / 4}
                                        </span>
                                    </div>
                                ))}
                            </Section>
                            <Section id="radius">
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                    {[
                                        ["rounded-none", "0px", "Tables and panels"],
                                        ["rounded-xs", "2px", "Badges and checkboxes"],
                                        ["rounded-sm", "4px", "Buttons and inputs"],
                                        ["rounded-md", "6px", "Cards, menus and dialogs"],
                                        ["rounded-full", "Full", "Radio buttons"],
                                    ].map(([radius, size, usage]) => (
                                        <div key={radius} className="flex flex-col gap-2 text-xs">
                                            <div
                                                className={cn(
                                                    "size-16 border border-primary/50 bg-primary/10",
                                                    radius,
                                                )}
                                            />
                                            <span className="font-mono">{size}</span>
                                            <span className="text-muted-foreground">{usage}</span>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            <Section id="treatments">
                                <div className="grid gap-4 text-sm sm:grid-cols-3">
                                    <div className="rounded-md border bg-card p-6">
                                        Solid surface
                                    </div>
                                    <div className="rounded-md border bg-card/50 p-6 shadow-xl backdrop-blur">
                                        Glass surface
                                    </div>
                                    <div className="rounded-md border border-mint/25 bg-mint/10 p-6 text-mint">
                                        Accent detail
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-medium">Grouped cards</h3>
                                    <p className="text-sm text-muted-foreground">
                                        Use CardGroup to connect related sections. Each flat card
                                        keeps its rounded corners and shares a 1px border with its
                                        neighbor.
                                    </p>
                                </div>
                                <CardGroup className="max-w-md">
                                    <Card variant="flat" className="p-4 text-sm font-medium">
                                        Monthly activity
                                    </Card>
                                    <Card variant="flat" className="divide-y divide-subtle">
                                        <div className="flex justify-between p-4">
                                            Salary{" "}
                                            <span className="font-mono text-mint">+₱45,000</span>
                                        </div>
                                        <div className="flex justify-between p-4">
                                            Groceries{" "}
                                            <span className="font-mono text-destructive">
                                                -₱1,500
                                            </span>
                                        </div>
                                    </Card>
                                    <Card
                                        variant="flat"
                                        className="flex-row justify-between p-4 font-medium"
                                    >
                                        Net income <span className="font-mono">₱43,500</span>
                                    </Card>
                                </CardGroup>
                            </Section>
                            <Section id="motion">
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    Press and hold a button to preview its scale. Selects, date
                                    pickers, and toggles stay at their original size. Only the
                                    homepage's View resume arrow moves on hover or keyboard focus.
                                    Both effects respect reduced motion.
                                </p>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Button onPress={() => toast.success("Button pressed")}>
                                        Try a press
                                    </Button>
                                    <TanstackLinkButton to="/" variant="secondary">
                                        Homepage <ArrowUpRightIcon />
                                    </TanstackLinkButton>
                                </div>
                            </Section>
                            <Section id="components">
                                <h3 className="text-sm text-mint">Buttons</h3>
                                <div className="flex flex-wrap gap-3">
                                    {(
                                        [
                                            "default",
                                            "secondary",
                                            "outline",
                                            "ghost",
                                            "destructive",
                                            "link",
                                        ] as const
                                    ).map((variant) => (
                                        <Button
                                            key={variant}
                                            variant={variant}
                                            className="capitalize"
                                            onPress={() => setAction(variant)}
                                        >
                                            {variant}
                                        </Button>
                                    ))}
                                    <Button isDisabled>Disabled</Button>
                                </div>
                                <p role="status" className="text-sm text-muted-foreground">
                                    {action
                                        ? `Pressed: ${action}`
                                        : "Press any enabled button to test it."}
                                </p>
                                <h3 className="text-sm text-mint">Badges</h3>
                                <div className="flex flex-wrap gap-3">
                                    <Badge>Primary</Badge>
                                    <Badge variant="secondary">Secondary</Badge>
                                    <Badge variant="outline">Outline</Badge>
                                    <Badge variant="success">Success</Badge>
                                    <Badge variant="warning">Warning</Badge>
                                    <Badge variant="destructive">Error</Badge>
                                </div>
                                <h3 className="text-sm text-mint">
                                    Connected controls and overlays
                                </h3>
                                <div className="flex flex-wrap items-center gap-4">
                                    <ToggleGroup
                                        aria-label="Preview period"
                                        variant="outline"
                                        spacing={0}
                                        defaultSelectedKeys={["week"]}
                                    >
                                        <ToggleGroupItem id="day">Day</ToggleGroupItem>
                                        <ToggleGroupItem id="week">Week</ToggleGroupItem>
                                        <ToggleGroupItem id="month">Month</ToggleGroupItem>
                                    </ToggleGroup>
                                    <DatePicker
                                        aria-label="Preview date"
                                        value={date}
                                        onChange={setDate}
                                    />
                                    <DialogTrigger>
                                        <Button variant="outline">Open dialog</Button>
                                        <Dialog>
                                            <DialogHeader>
                                                <DialogTitle>Dialog preview</DialogTitle>
                                                <DialogDescription>
                                                    Elevated surfaces use a stronger border and
                                                    larger corners.
                                                </DialogDescription>
                                            </DialogHeader>
                                        </Dialog>
                                    </DialogTrigger>
                                </div>
                            </Section>
                        </div>
                    </div>
                </AppContainer.Main>
            </div>
        </AppContainer.Root>
    );
}
