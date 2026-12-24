import { registerOTel } from '@vercel/otel'

export async function register() {
	registerOTel({ serviceName: 'docker-image-checker' })

	console.log(`
██████╗  ██████╗  ██████╗██╗  ██╗███████╗██████╗     ██╗███╗   ███╗ █████╗  ██████╗ ███████╗     ██████╗██╗  ██╗███████╗ ██████╗██╗  ██╗███████╗██████╗ 
██╔══██╗██╔═══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗    ██║████╗ ████║██╔══██╗██╔════╝ ██╔════╝    ██╔════╝██║  ██║██╔════╝██╔════╝██║ ██╔╝██╔════╝██╔══██╗
██║  ██║██║   ██║██║     █████╔╝ █████╗  ██████╔╝    ██║██╔████╔██║███████║██║  ███╗█████╗      ██║     ███████║█████╗  ██║     █████╔╝ █████╗  ██████╔╝
██║  ██║██║   ██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗    ██║██║╚██╔╝██║██╔══██║██║   ██║██╔══╝      ██║     ██╔══██║██╔══╝  ██║     ██╔═██╗ ██╔══╝  ██╔══██╗
██████╔╝╚██████╔╝╚██████╗██║  ██╗███████╗██║  ██║    ██║██║ ╚═╝ ██║██║  ██║╚██████╔╝███████╗    ╚██████╗██║  ██║███████╗╚██████╗██║  ██╗███████╗██║  ██║
╚═════╝  ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝    ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝     ╚═════╝╚═╝  ╚═╝╚══════╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝`)

	// Los efectos secundarios deben vivir dentro de register(): se ejecuta una
	// sola vez al iniciar el servidor, no al importar el módulo.
	if (process.env.NEXT_RUNTIME === 'nodejs') {
		const htpasswd = process.env.AUTH_HTPASSWD
		if (htpasswd && /(?:\$apr1\$|\{SHA\})/.test(htpasswd)) {
			console.warn(
				'[auth] AUTH_HTPASSWD contiene hashes APR1 o SHA1 sin sal. Usa bcrypt (formato por defecto de /api/htpasswd-hash) y migra las credenciales.'
			)
		}

		const { initScheduler, stopScheduler } = await import(
			'./lib/notifications/scheduler'
		)
		initScheduler()

		// Inbound long-polling bot for one-tap Telegram image updates. Runs
		// beside the scheduler; env-gated + globalThis singleton (R4.1/R4.2).
		const { initTelegramPolling, stopTelegramPolling } = await import(
			'./lib/notifications/telegram-polling'
		)
		initTelegramPolling()

		// Graceful stop on SIGTERM/SIGINT so getUpdates loops end cleanly (R15).
		const handleShutdown = async (signal: string) => {
			console.log(
				`[instrumentation] ${signal} received, stopping scheduler and Telegram polling`
			)
			stopScheduler()
			stopTelegramPolling()
		}
		process.once('SIGTERM', () => void handleShutdown('SIGTERM'))
		process.once('SIGINT', () => void handleShutdown('SIGINT'))
	}
}
