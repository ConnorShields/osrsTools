package com.osrstools;

import java.awt.BorderLayout;
import javax.swing.JButton;
import javax.swing.JLabel;
import net.runelite.client.ui.PluginPanel;

class OsrsToolsPanel extends PluginPanel
{
	private final JLabel status = new JLabel();

	OsrsToolsPanel(Runnable onSend)
	{
		setLayout(new BorderLayout(0, 10));

		JButton send = new JButton("Send to website");
		send.setFocusable(false);
		send.addActionListener(e -> onSend.run());

		add(send, BorderLayout.NORTH);
		add(status, BorderLayout.CENTER);
	}

	void setStatus(String text)
	{
		// The html tag makes the label wrap
		status.setText("<html>" + text + "</html>");
	}
}
