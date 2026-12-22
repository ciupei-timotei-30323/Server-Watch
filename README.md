# Server Watch

## Layout

- `ServerWatch.slnx` — root .NET solution.
- `src/Server` — ASP.NET Core web project.
- `src/Agent` — .NET Worker Service.
- `src/Contracts` — shared class library.
- `src/web` — React, Vite, TypeScript, and shadcn/ui.
- `tests/Server.Tests` — xUnit tests.
- `deploy` — server image and agent deployment placeholders.

## Local commands

Build the static frontend and verify the .NET projects:

```sh
cd src/web
npm ci
npm run build

cd ../..
dotnet restore
dotnet build
dotnet test
```

Run the server:

```sh
dotnet run --project src/Server
```

Run the agent in a separate terminal:

```sh
dotnet run --project src/Agent
```

For frontend development, run `npm run dev` from `src/web`.
