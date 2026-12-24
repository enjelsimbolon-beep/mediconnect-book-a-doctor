import moment from "moment";

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const formatDate = (d) => moment(d).format("ddd, D MMM YYYY, HH:mm");
export const formatFee = (n) => `Rp${Number(n).toLocaleString("id-ID")}`;
export const isPast = (d) => moment(d, "YYYY-MM-DD HH:mm").isBefore(moment());
export const dayReached = (d) => d.slice(0, 10) <= moment().format("YYYY-MM-DD");
