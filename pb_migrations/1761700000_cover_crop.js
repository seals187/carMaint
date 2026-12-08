/// <reference path="../pb_data/types.d.ts" />

// Section of the cover photo: { x, y, zoom } (see coverCrop in pb_public/core.js), empty = centred.
// The cover is drawn from a thumbnail that keeps the photo's proportions (1024x0), so the
// section can be chosen from the whole photo.

migrate((app) => {
  const cars = app.findCollectionByNameOrId('cars');
  cars.fields.add(new JSONField({ name: 'coverCrop', maxSize: 200 }));
  cars.fields.getByName('photos').thumbs = ['640x360', '300x225', '1024x0'];
  app.save(cars);
}, (app) => {
  const cars = app.findCollectionByNameOrId('cars');
  cars.fields.removeByName('coverCrop');
  cars.fields.getByName('photos').thumbs = ['640x360', '300x225'];
  app.save(cars);
});
