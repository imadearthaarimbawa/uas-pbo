<?php
/** Abstract contract inherited by every API endpoint controller. */
abstract class ApiController
{
    abstract public function handle(): void;
}
