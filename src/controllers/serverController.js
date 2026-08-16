import { prisma } from '../lib/prisma.js';
import { logAudit } from '../utils/logger.js';

export const createServer = async (req, res, next) => {
  try {
    const { name, cpuCores, ramMb, diskGb } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Server name is required.' });
    }

    const server = await prisma.server.create({
      data: {
        name,
        cpuCores: cpuCores || 1,
        ramMb: ramMb || 1024,
        diskGb: diskGb || 25,
        userId: req.user.id,
        status: 'RUNNING',
      },
    });

    const availableIp = await prisma.iPAddress.findFirst({
      where: { status: 'AVAILABLE' },
    });

    if (availableIp) {
      await prisma.iPAddress.update({
        where: { id: availableIp.id },
        data: {
          status: 'ASSIGNED',
          serverId: server.id,
        },
      });
    }

    await logAudit(req.user.id, 'SERVER_CREATED', { serverId: server.id, name: server.name });

    const updatedServer = await prisma.server.findUnique({
      where: { id: server.id },
      include: { ipAddress: true },
    });

    res.status(201).json({ server: updatedServer });
  } catch (error) {
    next(error);
  }
};

export const listServers = async (req, res, next) => {
  try {
    const isUserAdmin = req.user.role === 'ADMIN';
    const whereClause = isUserAdmin ? {} : { userId: req.user.id };

    const servers = await prisma.server.findMany({
      where: whereClause,
      include: { ipAddress: true, user: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ servers });
  } catch (error) {
    next(error);
  }
};

export const getServerById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const server = await prisma.server.findUnique({
      where: { id },
      include: { ipAddress: true, user: { select: { id: true, email: true } } },
    });

    if (!server) {
      return res.status(404).json({ error: 'Server not found.' });
    }

    if (req.user.role !== 'ADMIN' && server.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json({ server });
  } catch (error) {
    next(error);
  }
};

export const rebootServer = async (req, res, next) => {
  try {
    const { id } = req.params;

    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) {
      return res.status(404).json({ error: 'Server not found.' });
    }

    if (req.user.role !== 'ADMIN' && server.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const updatedServer = await prisma.server.update({
      where: { id },
      data: { status: 'REBOOTING' },
    });

    await logAudit(req.user.id, 'SERVER_REBOOT', { serverId: id });

    res.json({ message: 'Server reboot initiated.', server: updatedServer });
  } catch (error) {
    next(error);
  }
};

export const stopServer = async (req, res, next) => {
  try {
    const { id } = req.params;

    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) {
      return res.status(404).json({ error: 'Server not found.' });
    }

    if (req.user.role !== 'ADMIN' && server.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const updatedServer = await prisma.server.update({
      where: { id },
      data: { status: 'STOPPED' },
    });

    await logAudit(req.user.id, 'SERVER_STOP', { serverId: id });

    res.json({ message: 'Server stopped.', server: updatedServer });
  } catch (error) {
    next(error);
  }
};

export const deleteServer = async (req, res, next) => {
  try {
    const { id } = req.params;

    const server = await prisma.server.findUnique({
      where: { id },
      include: { ipAddress: true },
    });

    if (!server) {
      return res.status(404).json({ error: 'Server not found.' });
    }

    if (req.user.role !== 'ADMIN' && server.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    if (server.ipAddress) {
      await prisma.iPAddress.update({
        where: { id: server.ipAddress.id },
        data: { status: 'AVAILABLE', serverId: null },
      });
    }

    await prisma.server.delete({ where: { id } });

    await logAudit(req.user.id, 'SERVER_DELETED', { serverId: id, name: server.name });

    res.json({ message: 'Server deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
