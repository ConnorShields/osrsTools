package com.osrstools;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;

/**
 * Windows won't open links as long as a whole bank. This gives the browser a short link to this computer instead,
 * which redirects once to the long one and then stops working.
 */
@Slf4j
class Handoff
{
	private static final int WAIT_MS = 30_000;
	private static final int READ_MS = 2_000;

	private Handoff()
	{
	}

	/**
	 * @return a short link that redirects to the target
	 */
	static String start(String target) throws IOException
	{
		// Only this computer can connect, and the random path stops other pages guessing the link
		ServerSocket server = new ServerSocket(0, 5, InetAddress.getByName("127.0.0.1"));
		String path = "/" + UUID.randomUUID();

		Thread thread = new Thread(() -> serve(server, path, target), "osrs-tools-handoff");
		thread.setDaemon(true);
		thread.start();
		return "http://127.0.0.1:" + server.getLocalPort() + path;
	}

	private static void serve(ServerSocket server, String path, String target)
	{
		long end = System.currentTimeMillis() + WAIT_MS;
		try (server)
		{
			for (long left = WAIT_MS; left > 0; left = end - System.currentTimeMillis())
			{
				server.setSoTimeout((int) left);
				try (Socket socket = server.accept())
				{
					if (answer(socket, path, target))
					{
						return;
					}
				}
				catch (SocketTimeoutException e)
				{
					// Nothing useful on that connection, or time is up. The loop checks which.
				}
			}
		}
		catch (IOException e)
		{
			log.warn("Could not hand the bank to the browser", e);
		}
	}

	private static boolean answer(Socket socket, String path, String target) throws IOException
	{
		socket.setSoTimeout(READ_MS);
		BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.US_ASCII));
		String request = reader.readLine();
		boolean found = request != null && request.startsWith("GET " + path + " ");
		for (String header = request; header != null && !header.isEmpty(); )
		{
			header = reader.readLine();
		}

		String response = (found ? "HTTP/1.1 302 Found\r\nLocation: " + target + "\r\n" : "HTTP/1.1 404 Not Found\r\n")
			+ "Cache-Control: no-store\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
		socket.getOutputStream().write(response.getBytes(StandardCharsets.US_ASCII));
		socket.getOutputStream().flush();
		return found;
	}
}
