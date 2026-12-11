const path = require("path");
const winston = require("winston");

const { combine, errors, json, printf, timestamp, colorize } = winston.format;
const consoleFormat = printf(({ timestamp: time, level, message, ...metadata }) => {
  const details = Object.keys(metadata).length ? ` ${JSON.stringify(metadata)}` : "";
  return `${time} ${level}: ${message}${details}`;
});
const fileFormat = combine(
  timestamp(),
  errors({ stack: true }),
  winston.format((info) => {
    const { timestamp: time, level, message, ...metadata } = info;
    return {
      ...metadata,
      timestamp: time,
      level: level.toUpperCase(),
      event: info.event || message
    };
  })(),
  json()
);

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  defaultMeta: { service: "pulsework-api" },
  transports: [
    new winston.transports.Console({
      format: combine(colorize(), timestamp(), errors({ stack: true }), consoleFormat)
    }),
    new winston.transports.File({
      filename: path.join(__dirname, "..", "logs", "app.log"),
      format: fileFormat
    })
  ]
});

module.exports = logger;
