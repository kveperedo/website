import { CommandBlock } from "../components/command-block";
import { PromptBlock } from "../components/prompt-block";
import { Setup } from "../components/setup";
import { SetupCommands } from "../components/setup-commands";

const WORKTRUNK_PROMPT =
    "Install worktrunk with Homebrew, install its zsh shell integration, and install the OpenCode activity plugin. Add a `wt fresh` alias to ~/.config/worktrunk/config.toml that fetches origin/main before creating a worktree with --base origin/main, then make the `wtc` and `wtn` shortcuts in ~/.zshrc call `wt fresh`. In ~/.config/opencode/plugins/worktrunk.ts, update strategy.create to fetch origin/main and use it as the base for new worktrees, following the exact snippet below. Include commands for creating, switching, listing, and removing worktrees. Preserve a post-start hook that runs `wt step copy-ignored` to copy gitignored files into new worktrees, and exclude node_modules/ from the copy since pnpm rebuilds it from its store.";

const OPENCODE_CONFIG_PROMPT =
    "Clone https://github.com/kveperedo/opencode-config.git into ~/repositories/opencode-config, then run ./scripts/install.sh --dry-run to preview and ./scripts/install.sh --apply to install its global OpenCode agents and skills.";

const GIT_PROMPT =
    "Add pusho and pullm aliases to ~/.gitconfig. pusho pushes the current branch to origin and sets its upstream; pullm pulls with rebase from master, or main if master does not exist. Also set up SSH authentication for GitHub.";

export const WorktrunkSetup = () => {
    return (
        <Setup.Item
            label={
                <>
                    Worktrunk <Setup.Dash />
                    <Setup.Link href="https://worktrunk.dev" />
                </>
            }
        >
            <PromptBlock prompt={WORKTRUNK_PROMPT} />
            <SetupCommands>
                <CommandBlock
                    command={`# Install worktrunk
brew install worktrunk

# Install shell integration
wt config shell install
if command -v wt >/dev/null 2>&1; then eval "$(command wt config shell init zsh)"; fi

# Install the OpenCode activity plugin
wt config plugins opencode install

# Create new worktrees from the latest origin/main
wt fresh <branch>

# Switch to an existing worktree
wt switch <branch>
wt list
wt remove

# Add shortcuts to ~/.zshrc
wtc() { wt fresh "$@"; }
wtn() { wt fresh "$@"; }

# These shortcuts fetch origin/main before creating the worktree
wtc <branch>`}
                />
                <CommandBlock
                    language="~/.config/worktrunk/config.toml"
                    command={`# Create new worktrees from the latest origin/main
[aliases]
fresh = "git fetch origin +refs/heads/main:refs/remotes/origin/main && wt switch --create {{ args }} --base origin/main"

# Copy gitignored files (caches, .env) into new worktrees
[post-start]
copy = "wt step copy-ignored"

# pnpm rebuilds node_modules from its store
[step.copy-ignored]
exclude = ["node_modules/"]`}
                />
                <CommandBlock
                    language="~/.config/opencode/plugins/worktrunk.ts"
                    command={`# In strategy.create, replace the default create/base handling with:
if (!exists) {
  await execute(
    "git",
    ["-C", sourceDirectory, "fetch", "origin", "+refs/heads/main:refs/remotes/origin/main"],
    context,
  );
  args.push("--create", "--base", "origin/main");
}`}
                />
            </SetupCommands>
        </Setup.Item>
    );
};

export const OpenCodeSetup = () => {
    return (
        <Setup.Item
            label={
                <>
                    OpenCode <Setup.Dash />
                    <Setup.Link href="https://opencode.ai" />
                </>
            }
        >
            <CommandBlock
                command={`# Install OpenCode
brew install opencode

# Start a session
opencode`}
            />
        </Setup.Item>
    );
};

export const OpenCodeConfigSetup = () => {
    return (
        <Setup.Item
            label={
                <>
                    OpenCode config <Setup.Dash />
                    <Setup.Link href="https://github.com/kveperedo/opencode-config" />
                </>
            }
        >
            <PromptBlock prompt={OPENCODE_CONFIG_PROMPT} />
            <SetupCommands>
                <CommandBlock
                    command={`# Clone the repository
git clone https://github.com/kveperedo/opencode-config.git ~/repositories/opencode-config
cd ~/repositories/opencode-config

# Preview, then apply the global agent and skill links
./scripts/install.sh --dry-run
./scripts/install.sh --apply

# Update an existing clone and reinstall
git pull
./scripts/install.sh --dry-run
./scripts/install.sh --apply`}
                />
            </SetupCommands>
        </Setup.Item>
    );
};

export const GitSetup = () => {
    return (
        <Setup.Item label="Git">
            <PromptBlock prompt={GIT_PROMPT} />
            <SetupCommands>
                <CommandBlock
                    command={`# Add pusho and pullm aliases to ~/.gitconfig
[alias]
    pullm = "!f() { branch=master; git show-ref --verify --quiet refs/remotes/origin/master || branch=main; git pull --rebase origin \\"$branch\\"; }; f"
    pusho = push -u origin HEAD

# pusho pushes the current branch to origin and sets its upstream
git pusho

# pullm pulls with rebase from master, or main if master does not exist
git pullm`}
                />
            </SetupCommands>
            <Setup.Item
                label={
                    <>
                        Setup SSH for Github
                        <Setup.Dash />
                        <Setup.Link href="https://docs.github.com/en/authentication/connecting-to-github-with-ssh" />
                    </>
                }
            />
        </Setup.Item>
    );
};
