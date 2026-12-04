import mongoose from 'mongoose';

export const { Schema, model } = mongoose;
export const ObjectId = Schema.Types.ObjectId;
export const ref = (name, extra = {}) => ({ type: ObjectId, ref: name, default: null, ...extra });
export const refs = (name) => [{ type: ObjectId, ref: name }];
export const str = (max = 200, extra = {}) => ({ type: String, trim: true, maxlength: max, default: '', ...extra });
export const req = (max = 200, extra = {}) => ({ type: String, trim: true, maxlength: max, required: true, ...extra });
export const noteSchema = new Schema({ note: req(2000), by: ref('User'), at: { type: Date, default: Date.now } });

export const makeSchema = (definition, options = {}) =>
  new Schema(definition, { timestamps: true, ...options, toJSON: { virtuals: false, versionKey: false, ...options.toJSON } });
